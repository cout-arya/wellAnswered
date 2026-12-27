import asyncio
from collections.abc import Callable

import httpx
import pytest
from pydantic import BaseModel

from app import gemini
from app.answers import MistakeList, WrittenLesson
from app.gemini import Question, ServiceProblem, ask, ask_both, meter
from tests.conftest import FakeGemini, reply


class Word(BaseModel):
    word: str


QUESTION = Question("rules", "input", Word)
BUSY = httpx.Response(503)
PER_MINUTE = httpx.Response(429, text="Limit of requests per minute")
PER_DAY = httpx.Response(429, text="Limit of requests per day")


def in_turn(*answers: object) -> Callable[[object], object]:
    """Gives each answer once, and then the last one for ever. "slow" never answers."""
    left = list(answers)

    def give(_: object) -> object:
        now = left.pop(0) if len(left) > 1 else left[0]
        return asyncio.sleep(60) if now == "slow" else now

    return give


async def test_does_not_ask_the_second_model_when_the_first_is_quick(fake: FakeGemini) -> None:
    fake.answer = in_turn({"word": "first"})
    assert (await ask(QUESTION)).word == "first"
    assert fake.models == ["gemini-3.6-flash"]
    assert (meter.get().requests, dict(meter.get().models)) == (1, {"gemini-3.6-flash": 1})


async def test_asks_the_second_at_once_after_a_failure_and_soon_when_the_first_stalls(fake: FakeGemini) -> None:
    fake.answer = in_turn(BUSY, {"word": "second"})
    assert (await ask(QUESTION)).word == "second"
    fake.answer = in_turn("slow", {"word": "second"})
    assert (await ask(QUESTION)).word == "second"
    assert fake.models == ["gemini-3.6-flash", "gemini-3.8-flash"] * 2


async def test_goes_on_when_an_answer_has_the_wrong_shape(fake: FakeGemini) -> None:
    fake.answer = in_turn("not json", {"other": 1}, httpx.Response(200, json={}), {"word": "good"})
    assert (await ask(QUESTION)).word == "good"
    assert len(fake.asked) == 4


async def test_skips_a_model_that_is_used_up_for_today_and_says_so_when_all_are(fake: FakeGemini) -> None:
    fake.answer = in_turn(PER_DAY, {"word": "next"})
    assert (await ask(QUESTION)).word == "next"
    fake.asked.clear()
    fake.answer = in_turn({"word": "x"})
    await ask(QUESTION)
    assert fake.models == ["gemini-3.8-flash"]
    fake.answer = in_turn(PER_DAY)
    for _ in range(2):
        with pytest.raises(ServiceProblem, match="used up") as problem:
            await ask(QUESTION)
        assert problem.value.code == "limit"


async def test_waits_and_tries_again_when_the_limit_of_a_minute_is_reached(fake: FakeGemini) -> None:
    fake.answer = in_turn(*[PER_MINUTE] * 5, {"word": "later"})
    assert (await ask(QUESTION)).word == "later"
    fake.answer = in_turn(PER_MINUTE)
    with pytest.raises(ServiceProblem, match="Wait a minute"):
        await ask(QUESTION)


async def test_a_refused_key_is_not_tried_again(fake: FakeGemini, monkeypatch: pytest.MonkeyPatch) -> None:
    fake.answer = in_turn(httpx.Response(403))
    with pytest.raises(ServiceProblem) as problem:
        await ask(QUESTION)
    assert problem.value.code == "bad_key"
    assert len(fake.asked) == 5
    monkeypatch.setenv("GEMINI_API_KEY", " ")
    for asking in (ask, ask_both):
        with pytest.raises(ServiceProblem) as problem:
            await asking(QUESTION)
        assert problem.value.code == "not_connected"


async def test_two_models_look_and_the_order_never_changes(fake: FakeGemini) -> None:
    async def answer(body: dict[str, str]) -> httpx.Response:
        # The first model is slower here, and still comes first.
        await asyncio.sleep(0.03 if body["model"] == gemini.PAIR[0] else 0)
        return reply({"word": body["model"]})

    fake.answer = answer
    assert [a.word for a in await ask_both(QUESTION)] == gemini.PAIR


async def test_one_of_two_is_enough_and_a_third_is_asked_when_both_fail(fake: FakeGemini) -> None:
    fake.answer = lambda body: {"word": "one"} if body["model"] == gemini.PAIR[1] else BUSY
    assert [a.word for a in await ask_both(QUESTION)] == ["one"]
    fake.answer = lambda body: {"word": "one"} if body["model"] == gemini.PAIR[1] else asyncio.sleep(60)
    assert [a.word for a in await ask_both(QUESTION)] == ["one"]
    fake.asked.clear()
    fake.answer = lambda body: BUSY if body["model"] in gemini.PAIR else {"word": "best"}
    assert [a.word for a in await ask_both(QUESTION)] == ["best"]
    assert fake.models[2] == "gemini-3.6-flash"


def test_a_schema_is_written_out_in_full_and_keeps_fields_called_title() -> None:
    lesson = gemini.schema_of(WrittenLesson)
    assert "$defs" not in lesson and "title" not in lesson
    part = lesson["properties"]["parts"]["items"]
    assert part["properties"]["title"] == {"type": "string", "minLength": 1, "maxLength": 60}
    assert part["additionalProperties"] is False
    kind = gemini.schema_of(MistakeList)["properties"]["mistakes"]["items"]["properties"]["kind"]
    assert kind == {"type": "string", "enum": ["grammar", "vocabulary", "sentence"]}
