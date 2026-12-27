import json
from collections.abc import Callable, Iterator
from typing import Any

import httpx
import pytest

from app import gemini
from app.gemini import Meter, meter

KEY = "only-for-these-tests"


def reply(content: object, status: int = 200) -> httpx.Response:
    """An answer in the way Gemini sends it."""
    text = content if isinstance(content, str) else json.dumps(content)
    return httpx.Response(
        status, json={"steps": [{"type": "model_output", "content": [{"type": "text", "text": text}]}]}
    )


class FakeGemini:
    """Answers with what a test wants, and remembers what was asked."""

    def __init__(self) -> None:
        self.asked: list[dict[str, Any]] = []
        self.answer: Callable[[dict[str, Any]], Any] = lambda _: {}

    async def __call__(self, request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        self.asked.append(body)
        found = self.answer(body)
        if hasattr(found, "__await__"):
            found = await found
        return found if isinstance(found, httpx.Response) else reply(found)

    @property
    def models(self) -> list[str]:
        return [body["model"] for body in self.asked]


def wants(body: dict[str, Any], name: str) -> bool:
    """Whether this question asks for something with that name."""
    return name in body["response_format"]["schema"]["properties"]


@pytest.fixture(autouse=True)
def quick(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """Makes every wait much shorter, and forgets which models are used up."""
    monkeypatch.setenv("GEMINI_API_KEY", "g")
    monkeypatch.setenv("AI_SERVICE_KEY", KEY)
    monkeypatch.setattr(gemini, "CAREFUL", [(model, after / 20) for model, after in gemini.CAREFUL])
    monkeypatch.setattr(gemini, "LIGHT", [(model, after / 20) for model, after in gemini.LIGHT])
    monkeypatch.setattr(gemini, "LIMIT_WAITS_S", (0.02, 0.03))
    monkeypatch.setattr(gemini, "BUSY_WAIT_S", 0.01)
    monkeypatch.setattr(gemini, "GRACE_S", 0.1)
    gemini.spent.clear()
    token = meter.set(Meter())
    yield
    meter.reset(token)
    gemini.spent.clear()


@pytest.fixture
def fake(monkeypatch: pytest.MonkeyPatch) -> FakeGemini:
    asked = FakeGemini()
    monkeypatch.setattr(gemini, "_client", httpx.AsyncClient(transport=httpx.MockTransport(asked)))
    return asked
