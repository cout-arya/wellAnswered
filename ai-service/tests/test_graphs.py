import asyncio
import time
from typing import Any

import httpx
import pytest

from app import gemini
from app.contract import Interview, LessonRequest, Turn
from app.gemini import ServiceProblem
from app.graphs.lesson import write_lesson
from app.graphs.report import make_report
from app.graphs.review import review_interview
from tests.conftest import FakeGemini, reply, wants

INTERVIEW = Interview.model_validate(
    {
        "plan": [{"type": "hr", "text": "Tell me about yourself."}, {"type": "project", "text": "Your project?"}],
        "background": {"targetRole": "Developer", "resumeText": "Built a shop app.", "jobDescription": ""},
        "stories": [
            {"title": "The new boy", "situation": "He was lost.", "action": "I helped.", "result": "He stayed."}
        ],
    }
)


def turns(*lines: tuple[str, int | None, str]) -> list[Turn]:
    speakers = {"P": "partner", "L": "learner"}
    return [
        Turn.model_validate({"id": f"t{at}", "speaker": speakers[who], "question": question, "text": text})
        for at, (who, question, text) in enumerate(lines)
    ]


SAID = turns(("P", 0, "Hello. Tell me about yourself."), ("L", 0, "I built the payment screen and I go to college."))
FIX = {"question": 1, "title": "Say the result", "why": "It shows value.", "instead": "It worked. My boss cried."}


def coach(body: dict[str, Any], **over: Any) -> Any:
    """Answers each kind of question as the real service would."""
    if wants(body, "fixes"):
        return over.get("fixes", {"fixes": [], "strengths": ["You gave a clear example."]})
    if wants(body, "answers"):
        stronger = "I built it myself. It has 900 users. In the end, …"
        review = {"question": 1, "covered": "partly", "note": " Add the result. ", "stronger": stronger}
        return {"answers": [review, {**review, "note": "A second one about the same question."}]}
    if wants(body, "invented"):
        return {"invented": over.get("invented", [])}
    if wants(body, "mistakes"):
        return over.get("mistakes", {"mistakes": []})
    if wants(body, "lines"):
        changes = [
            {"said": "I built the payment screen", "better": " I built it ", "why": "Shorter."},
            {"said": "I go to college", "better": "not in the natural way", "why": "Dropped."},
        ]
        lines = [
            {"line": 1, "repaired": "x", "natural": " I built it. ", "changes": changes},
            {"line": 7, "repaired": "x", "natural": "Nobody said this.", "changes": []},
        ]
        return {"lines": lines, "strengths": ["Good."], "swaps": [], "remember": ["The learner has an exam."]}
    raise AssertionError(body["response_format"])


async def test_reports_on_an_interview_and_removes_made_up_facts(fake: FakeGemini) -> None:
    fixes = [
        {**FIX, "quote": "I built the payment screen"},
        {**FIX, "quote": "words nobody said"},
        {**FIX, "question": 2, "quote": "I built the payment screen"},
    ]
    # Sentences are numbered after the one with 900 users is gone:
    # 1. I built it myself.  2. In the end, …  3. It worked.  4. My boss cried.
    fake.answer = lambda body: coach(
        body, invented=[4], fixes={"fixes": fixes, "strengths": [" Clear. ", "", "b", "c"]}
    )
    report = await make_report(SAID, INTERVIEW)
    assert report.interview is not None
    assert report.interview.model_dump(by_alias=True) == {
        "answers": {
            "0": {"covered": "partly", "note": "Add the result.", "stronger": "I built it myself. In the end, …"}
        },
        "fixes": [
            {
                "question": 0,
                "title": "Say the result",
                "quote": "I built the payment screen",
                "why": "It shows value.",
                "instead": "It worked.",
            }
        ],
        "strengths": ["Clear.", "b"],
    }
    assert report.natural == {"t1": "I built it."}
    assert [(c.said, c.better, c.why) for c in report.changes["t1"]] == [
        ("I built the payment screen", "I built it", "Shorter.")
    ]
    asked = next(body["input"] for body in fake.asked if wants(body, "fixes"))
    assert "The new boy: He was lost. I helped. He stayed." in asked
    # The question nobody reached is not sent.
    assert "Your project?" not in asked


async def test_asks_for_fixes_again_once_when_no_quote_is_real_and_then_stops(fake: FakeGemini) -> None:
    wrong = {"fixes": [{**FIX, "quote": "words nobody said"}], "strengths": ["Good."]}
    fake.answer = lambda body: coach(body, fixes=wrong)
    review = await review_interview(SAID, INTERVIEW)
    assert review.fixes == []
    assert sum(wants(body, "fixes") for body in fake.asked) == 2


async def test_does_not_ask_again_when_there_is_no_advice_to_give(fake: FakeGemini) -> None:
    fake.answer = coach
    await review_interview(SAID, INTERVIEW)
    assert sum(wants(body, "fixes") for body in fake.asked) == 1
    fake.asked.clear()
    await review_interview(SAID, INTERVIEW, wants_fixes=False)
    assert sum(wants(body, "fixes") for body in fake.asked) == 0


async def test_the_second_look_sees_what_was_found_and_may_fail(fake: FakeGemini) -> None:
    go = {
        "line": 1,
        "said": "I go to",
        "better": "I am going to",
        "kind": "grammar",
        "rule": "now",
        "reason": "It is now.",
    }

    def answer(body: dict[str, Any]) -> Any:
        if wants(body, "mistakes") and "ALREADY FOUND" in body["input"]:
            return httpx.Response(503)
        return coach(body, mistakes={"mistakes": [go]})

    fake.answer = answer
    report = await make_report(SAID, None)
    assert [m.said for m in report.mistakes] == ["I go to"]
    assert report.interview is None
    second = next(body["input"] for body in fake.asked if "ALREADY FOUND" in body["input"])
    assert 'L1: "I go to"' in second
    # The natural way is written afterwards, and knows the mistakes.
    rewriting = next(body["input"] for body in fake.asked if wants(body, "lines"))
    assert 'MISTAKES FOUND\nL1: "I go to" -> "I am going to". It is now.\n' in rewriting


async def test_jobs_run_together_and_a_chain_does_not_wait_for_another(fake: FakeGemini) -> None:
    async def slow(body: dict[str, Any]) -> Any:
        # The review is slow. The mistakes and the rewriting, one after the other, should not wait for it.
        await asyncio.sleep(0.5 if wants(body, "answers") else 0.1)
        if wants(body, "mistakes") or wants(body, "lines"):
            finished.append(time.perf_counter() - started)
        return coach(body)

    finished: list[float] = []
    fake.answer = lambda body: _response(slow(body))
    started = time.perf_counter()
    await make_report(SAID, INTERVIEW)
    assert len(finished) == 4
    assert max(finished) < 0.5
    assert time.perf_counter() - started < 0.9


async def _response(answer: Any) -> httpx.Response:
    return reply(await answer)


async def test_one_failed_job_stops_the_report_with_its_own_message(fake: FakeGemini) -> None:
    fake.answer = lambda body: httpx.Response(429, text="per day") if wants(body, "lines") else coach(body)
    # The light models are used up, so the rewriting cannot be done.
    with pytest.raises(ServiceProblem, match="used up"):
        await make_report(SAID, INTERVIEW)
    assert gemini.spent


async def test_long_talks_are_split_and_put_together_in_order(fake: FakeGemini) -> None:
    lines = [("P" if at % 2 == 0 else "L", None, f"line number{at} goes") for at in range(28)]
    talk = turns(*lines)

    async def answer(body: dict[str, Any]) -> httpx.Response:
        first = body["input"].split("\n")[2]
        # The first groups answer last.
        await asyncio.sleep(0.1 if "number1 " in first else 0)
        if not wants(body, "mistakes"):
            return reply(coach(body))
        said = first.removeprefix("L1: ").removesuffix(" goes")
        item = {"line": 1, "said": said, "better": "x", "kind": "grammar", "rule": "r", "reason": "s"}
        return reply({"mistakes": [item]})

    fake.answer = answer
    report = await make_report(talk, None)
    assert [m.turn_id for m in report.mistakes] == ["t1", "t13", "t25"]


async def test_an_answer_of_the_group_before_is_shown_but_never_marked(fake: FakeGemini) -> None:
    talk = turns(*[("L", None, f"answer number{at}") for at in range(7)])

    def answer(body: dict[str, Any]) -> Any:
        if not wants(body, "mistakes"):
            return coach(body)
        numbered = [(int(line[1]), line[4:]) for line in body["input"].split("\n")[1:] if line.startswith("L")]
        items = [
            {"line": n, "said": said, "better": "x", "kind": "grammar", "rule": "r", "reason": "s"}
            for n, said in numbered
        ]
        return {"mistakes": items}

    fake.answer = answer
    report = await make_report(talk, None)
    assert [m.turn_id for m in report.mistakes] == [f"t{at}" for at in range(7)]
    assert any(body["input"].startswith("TALK\nL0: answer number5\nL1: answer number6") for body in fake.asked)


LESSON = {"parts": [{"title": t, "text": f"{t} there."} for t in ("Hello", "Past", "Task")], "sounds": []}


def lesson_about(**over: Any) -> LessonRequest:
    heard = {"weak": [{"word": "delicious", "score": 20}, {"word": "colour", "score": 50}]}
    answer = {"speechMs": 20_000, "words": 40, "longPauses": 0, "fillers": 0, "repeats": 0, "sounds": heard}
    return LessonRequest.model_validate(
        {"strengths": "", "mistakes": [], "swaps": [], "answers": [answer], "interview": None, **over}
    )


async def test_a_lesson_always_teaches_the_unclear_words(fake: FakeGemini) -> None:
    tip = {"word": " Delicious ", "like": " di-LISH-us ", "tip": "Round your lips."}
    fake.answer = lambda _: {**LESSON, "sounds": [tip, {**tip, "tip": "A second one."}]}
    lesson = await write_lesson(lesson_about())
    assert [part.title for part in lesson.parts] == ["Hello", "Past", "Words to say clearly", "Task"]
    assert "Delicious. Delicious. Colour. Colour." in lesson.parts[2].text
    assert [(s.word, s.like, s.tip) for s in lesson.sounds] == [
        ("delicious", "di-LISH-us", "Round your lips."),
        ("colour", "", ""),
    ]
    fake.answer = lambda _: {**LESSON, "parts": [*LESSON["parts"], {"title": "Say it", "text": "Say Delicious."}]}
    assert len((await write_lesson(lesson_about())).parts) == 4


async def test_a_lesson_about_an_interview_has_the_advice_and_the_extra_rules(fake: FakeGemini) -> None:
    fake.answer = lambda _: LESSON
    main = [{"speechMs": 70_000, "words": 90, "longPauses": 0, "fillers": 0, "repeats": 0}]
    fix = {"question": 0, "title": "Say the result", "quote": "I built", "why": "It shows value.", "instead": ""}
    interview = {"plan": [{"type": "hr", "text": "Why us?"}], "fixes": [fix], "main": main}
    await write_lesson(lesson_about(interview=interview))
    asked = fake.asked[0]
    advice = 'ADVICE ON THE ANSWERS\n- Say the result. Question: "Why us?" They said "I built". It shows value.\n\n'
    assert advice in asked["input"]
    assert "Length of main answers: 70 seconds on average. Good." in asked["input"]
    assert "practice job interview" in asked["system_instruction"]
