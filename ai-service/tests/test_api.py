import asyncio
from collections.abc import AsyncIterator

import httpx
import pytest

from app.main import app
from tests.conftest import KEY, FakeGemini
from tests.test_graphs import LESSON, coach

TURNS = [{"id": "a", "speaker": "learner", "text": "I go to my secret place yesterday.", "question": None}]


@pytest.fixture
async def website() -> AsyncIterator[httpx.AsyncClient]:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://ai", headers={"x-service-key": KEY}) as client:
        yield client


async def test_makes_a_report_and_says_what_it_used(website: httpx.AsyncClient, fake: FakeGemini) -> None:
    fake.answer = coach
    response = await website.post("/reports", json={"turns": TURNS})
    assert response.status_code == 200
    body = response.json()
    assert body["report"]["interview"] is None
    assert body["report"]["remember"] == ["The learner has an exam."]
    # Two models look, one looks again, and one rewrites.
    assert body["used"]["requests"] == 3
    assert sum(body["used"]["models"].values()) == len(fake.asked) == 4


async def test_people_at_the_same_moment_are_counted_apart(website: httpx.AsyncClient, fake: FakeGemini) -> None:
    fake.answer = coach
    long = [{**TURNS[0], "id": str(at)} for at in range(8)]
    asked = [website.post("/reports", json={"turns": turns}) for turns in (TURNS, long, TURNS)]
    replies = [response.json() for response in await asyncio.gather(*asked)]
    # Eight answers make two groups, so twice the work.
    assert [reply["used"]["requests"] for reply in replies] == [3, 6, 3]


async def test_writes_a_lesson(website: httpx.AsyncClient, fake: FakeGemini) -> None:
    fake.answer = lambda _: LESSON
    about = {"strengths": "Good.", "mistakes": [], "swaps": [], "answers": [], "interview": None}
    body = (await website.post("/lessons", json=about)).json()
    assert [part["title"] for part in body["lesson"]["parts"]] == ["Hello", "Past", "Task"]


async def test_refuses_everyone_without_the_key(website: httpx.AsyncClient, monkeypatch: pytest.MonkeyPatch) -> None:
    assert (await website.get("/health")).json() == {"ok": True}
    for path in ("/reports", "/reviews", "/lessons"):
        for key in ("", "wrong", KEY + "x", "ключ"):
            headers = {"x-service-key": key.encode()}
            assert (await website.post(path, json={"turns": TURNS}, headers=headers)).status_code == 401
    assert (await website.get("/ready")).json() == {"ready": True}
    assert (await website.get("/ready", headers={"x-service-key": "wrong"})).status_code == 401
    monkeypatch.setenv("GEMINI_API_KEY", "")
    assert (await website.get("/ready")).status_code == 503
    monkeypatch.setenv("AI_SERVICE_KEY", "")
    assert (await website.post("/reports", json={"turns": TURNS}, headers={"x-service-key": ""})).status_code == 503
    for path in ("/docs", "/redoc", "/openapi.json"):
        assert (await website.get(path)).status_code == 404


async def test_names_wrong_fields_but_never_repeats_what_they_hold(website: httpx.AsyncClient) -> None:
    response = await website.post("/reports", json={"turns": [{**TURNS[0], "speaker": "secret person"}]})
    assert response.status_code == 422
    assert response.json()["fields"] == ["turns.0.speaker"]
    assert "secret" not in response.text


async def test_a_problem_has_a_message_for_the_learner_and_the_count(
    website: httpx.AsyncClient, fake: FakeGemini, caplog: pytest.LogCaptureFixture
) -> None:
    fake.answer = lambda _: httpx.Response(403, text="secret place")
    response = await website.post("/reports", json={"turns": TURNS})
    assert response.status_code == 502
    assert response.json()["code"] == "bad_key"
    assert response.json()["used"]["requests"] > 0
    # Nothing that a learner said is ever written to the log.
    assert caplog.text and "secret" not in caplog.text
