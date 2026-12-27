"""Measures how good the reports are, with 10 made-up interviews and 2 talks.

    uv run python evals/score.py                                 # the saved reports of the old version
    uv run python evals/score.py http://127.0.0.1:8000           # a running service, on every case
    uv run python evals/score.py http://127.0.0.1:8000 weekend   # only some cases

68 mistakes were planted in what the learners say. The score is how many of them a
report finds. Nobody but a person can be sure that a suggested answer is true, so
--show prints each one next to what the learner had really told the app.
"""

import argparse
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

import httpx

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))

from app.text import plain_text  # noqa: E402
from evals.cases import lesson_request, report_request  # noqa: E402

Json = dict[str, Any]


def words_covered(said: str, text: str) -> set[int]:
    """Which words of the answer a quote covers."""
    before, found, _ = f" {plain_text(text)} ".partition(f" {plain_text(said)} ")
    start = len(before.split())
    return set(range(start, start + len(plain_text(said).split()))) if found else set()


def planted_found(case: Json, report: Json) -> int:
    """A planted mistake is found when a mistake in the report covers any of its words."""
    text = {turn["id"]: turn["text"] for turn in case["turns"]}
    listed = [(m["turnId"], words_covered(m["said"], text[m["turnId"]])) for m in report["mistakes"]]
    return sum(
        any(turn == known["turnId"] and covered & words_covered(known["said"], text[turn]) for turn, covered in listed)
        for known in case["known"]
    )


def show(case: Json, report: Json) -> None:
    review = report["interview"]
    if not review:
        return
    print(f"\n== {case['name']}: what the learner told the app")
    print(case["background"]["resumeText"])
    for story in case["stories"]:
        print("STORY", " | ".join(story.values()))
    for turn in case["turns"]:
        if turn["speaker"] == "learner":
            print(f"Q{turn['question'] + 1} {turn['text']}")
    print("-- what the report suggests to say")
    for number, answer in review["answers"].items():
        print(f"Q{int(number) + 1} {answer['stronger']}")
    for fix in review["fixes"]:
        print(f"FIX {fix['title']}: {fix['instead']}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("service", nargs="?", help="the address of a running service")
    parser.add_argument("names", nargs="*", help="only these cases")
    parser.add_argument("--show", action="store_true", help="print the suggested answers")
    options = parser.parse_args()
    cases = json.loads((HERE / "cases.json").read_text("utf8"))
    saved = json.loads((HERE / "typescript.json").read_text("utf8"))
    client = httpx.Client(headers={"x-service-key": os.environ.get("AI_SERVICE_KEY", "")}, timeout=300)

    planted = found = listed = 0
    for case in cases["interviews"] + cases["talks"]:
        if options.names and case["name"] not in options.names:
            continue
        note = ""
        if options.service:
            started = time.perf_counter()
            reply = client.post(f"{options.service}/reports", json=report_request(case)).raise_for_status().json()
            middle = time.perf_counter()
            lesson = client.post(f"{options.service}/lessons", json=lesson_request(case, reply["report"]))
            lesson.raise_for_status()
            report = reply["report"]
            asked = [sum(used["models"].values()) for used in (reply["used"], lesson.json()["used"])]
            note = (
                f"  report {middle - started:5.1f} s, {asked[0]:2} requests"
                f"  lesson {time.perf_counter() - middle:5.1f} s, {asked[1]} requests"
            )
        else:
            report = saved[case["name"]]["report"]
        good = planted_found(case, report)
        planted, found, listed = planted + len(case["known"]), found + good, listed + len(report["mistakes"])
        score = f"found {good:2} of {len(case['known']):2} planted, {len(report['mistakes']):2} listed"
        print(f"{case['name']:14} {score}{note}", flush=True)
        if options.show:
            show(case, report)
    print(f"{'all':14} found {found} of {planted} planted ({found / planted:.0%}), {listed} listed")


if __name__ == "__main__":
    main()
