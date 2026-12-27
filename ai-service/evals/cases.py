"""Turns a made-up interview into what the website would send."""

from typing import Any

Json = dict[str, Any]


def report_request(case: Json) -> Json:
    turns = [{key: turn[key] for key in ("id", "speaker", "question", "text")} for turn in case["turns"]]
    if "plan" not in case:
        return {"turns": turns, "interview": None}
    return {"turns": turns, "interview": {key: case[key] for key in ("plan", "background", "stories")}}


def lesson_request(case: Json, report: Json) -> Json:
    spoken = [turn for turn in case["turns"] if turn["speaker"] == "learner"]
    interview = report["interview"]
    asked: Json = {
        "strengths": " ".join((interview or {}).get("strengths") or report["strengths"]),
        "mistakes": report["mistakes"],
        "swaps": report["swaps"],
        "answers": [turn["speech"] for turn in spoken],
        "interview": None,
    }
    if interview:
        # The longest answer to each question that was reached.
        reached = sorted({turn["question"] for turn in spoken})
        main = [max((t["speech"] for t in spoken if t["question"] == q), key=lambda s: s["speechMs"]) for q in reached]
        asked["interview"] = {"plan": case["plan"], "fixes": interview["fixes"], "main": main}
    return asked
