"""The only file that talks to Gemini.

The free service sometimes stalls or runs out, so a second model is asked while the
first is still thinking, and the first good answer is used. All waiting and trying
again happens here. The graphs do not repeat a step for that reason.
"""

import asyncio
import json
import logging
import os
import re
import time
from collections import Counter
from contextvars import ContextVar
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

import httpx
from pydantic import BaseModel, ValidationError

log = logging.getLogger("wellanswered")

Code = Literal["not_connected", "bad_key", "limit", "unavailable"]


class ServiceProblem(Exception):
    """A problem with Gemini, with a message that the learner can act on."""

    def __init__(self, code: Code, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class Busy(Exception):
    """`today` is set when the free requests of a whole day are used up."""

    def __init__(self, today: bool) -> None:
        super().__init__("Gemini's daily limit" if today else "Gemini answered 429")
        self.today = today


@dataclass
class Meter:
    """Counts what one report asks of Gemini."""

    requests: int = 0
    models: Counter[str] = field(default_factory=Counter)


meter: ContextVar[Meter] = ContextVar("meter")

# The website reads the same file, so both always use the same models.
_MODELS = json.loads((Path(__file__).parent / "models.json").read_text("utf8"))
Attempt = tuple[str, float]
CAREFUL: list[Attempt] = [(m["model"], m["after"] / 1000) for m in _MODELS["careful"]]
LIGHT: list[Attempt] = [(m["model"], m["after"] / 1000) for m in _MODELS["light"]]
PAIR: list[str] = _MODELS["pair"]

TIMEOUT_S = 40.0
# The free limit also counts requests by the minute.
LIMIT_WAITS_S = (20.0, 30.0)
BUSY_WAIT_S = 3.0
# Once one of two models has answered, the other gets this much longer.
GRACE_S = 12.0

SPENT_FOR_S = 60 * 60
#: Models with no free requests left today, and when to ask them again.
spent: dict[str, float] = {}

_client: httpx.AsyncClient | None = None


def client() -> httpx.AsyncClient:
    """One client for everything, so that connections are used again."""
    global _client
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(limits=httpx.Limits(max_keepalive_connections=20, keepalive_expiry=60))
    return _client


async def close() -> None:
    if _client is not None:
        await _client.aclose()


def _key() -> str:
    return os.environ.get("GEMINI_API_KEY", "").strip()


def connected() -> bool:
    return bool(_key())


def _address() -> str:
    # The address changes only in tests, which use a stand-in.
    return os.environ.get("GEMINI_URL") or "https://generativelanguage.googleapis.com"


def _available(model: str) -> bool:
    return spent.get(model, 0) < time.monotonic()


def schema_of(shape: type[BaseModel]) -> dict[str, Any]:
    """The JSON schema of an answer, written out in full, without references and names."""
    raw = shape.model_json_schema()
    named = raw.pop("$defs", {})

    def tidy(part: Any) -> Any:
        if isinstance(part, list):
            return [tidy(item) for item in part]
        if not isinstance(part, dict):
            return part
        if "$ref" in part:
            return tidy(named[part["$ref"].rsplit("/", 1)[1]])
        # A property may itself be called "title". Only names given to shapes are removed.
        clean = {key: tidy(value) for key, value in part.items() if not (key == "title" and isinstance(value, str))}
        if clean.get("type") == "object":
            clean["additionalProperties"] = False
        return clean

    return {"$schema": "https://json-schema.org/draft/2020-12/schema", **tidy(raw)}


@dataclass(frozen=True)
class Question[Answer: BaseModel]:
    """`input` can hold text written by anyone, so what the AI must do goes in `rules`."""

    rules: str
    input: str
    answer: type[Answer]
    thinking: Literal["minimal", "low", "medium"] = "minimal"


async def _ask[Answer: BaseModel](model: str, question: Question[Answer]) -> Answer:
    """Asks one model once. The answer is checked against its shape."""
    meter.get().models[model] += 1
    try:
        async with asyncio.timeout(TIMEOUT_S):
            response = await client().post(
                f"{_address()}/v1beta/interactions",
                headers={"x-goog-api-key": _key()},
                json={
                    "model": model,
                    "store": False,
                    "generation_config": {"thinking_level": question.thinking},
                    "system_instruction": question.rules,
                    "input": question.input,
                    "response_format": {
                        "type": "text",
                        "mime_type": "application/json",
                        "schema": schema_of(question.answer),
                    },
                },
                timeout=None,  # The whole request is timed above.
            )
        if response.status_code in (401, 403):
            raise ServiceProblem("bad_key", "Gemini refused the key. Check GEMINI_API_KEY in .env.local.")
        if response.status_code == 429:
            today = re.search("per day", response.text, re.IGNORECASE) is not None
            if today:
                spent[model] = time.monotonic() + SPENT_FOR_S
            raise Busy(today)
        response.raise_for_status()
        steps = [step for step in response.json()["steps"] if step.get("type") == "model_output"]
        text = "".join(part.get("text") or "" for step in steps for part in step.get("content") or [])
        return question.answer.model_validate_json(text)
    except Exception as error:
        # Only the kind of problem is written down, because the text may be personal.
        kind = "wrong shape" if isinstance(error, (ValidationError, KeyError, ValueError)) else type(error).__name__
        log.warning("%s failed: %s", model, str(error) if isinstance(error, Busy) else kind)
        raise


async def _stop(tasks: set[asyncio.Task[Any]]) -> None:
    for task in tasks:
        task.cancel()
    await asyncio.gather(*tasks, return_exceptions=True)


def _used_up() -> ServiceProblem:
    return ServiceProblem(
        "limit", "Today's free Gemini requests are used up. Try again tomorrow. Everything you said is saved."
    )


def _explain(problems: list[BaseException]) -> ServiceProblem:
    """Turns what went wrong into one message for the learner."""
    known = next((p for p in problems if isinstance(p, ServiceProblem)), None)
    if known:
        return known
    if problems and all(isinstance(p, Busy) and p.today for p in problems):
        return _used_up()
    if any(isinstance(p, Busy) for p in problems):
        return ServiceProblem("limit", "The free Gemini limit was reached. Wait a minute and try again.")
    return ServiceProblem("unavailable", "Gemini did not give a usable answer. Try again in a moment.")


async def _in_turn[Answer: BaseModel](question: Question[Answer], attempts: list[Attempt]) -> Answer:
    """Asks each model after its own wait, or at once when every earlier one has failed."""
    if not connected():
        raise ServiceProblem("not_connected", "Gemini is not connected. Add GEMINI_API_KEY to .env.local.")
    order = [attempt for attempt in attempts if _available(attempt[0])]
    if not order:
        raise _used_up()
    meter.get().requests += 1
    started = time.monotonic()
    running: set[asyncio.Task[Answer]] = set()
    problems: list[BaseException] = []

    async def first_good(until: float | None) -> Answer | None:
        """Waits for a good answer. `None` means that the next model should be asked."""
        nonlocal running
        while running:
            left = None if until is None else until - time.monotonic()
            if left is not None and left <= 0:
                return None
            done, running = await asyncio.wait(running, timeout=left, return_when=asyncio.FIRST_COMPLETED)
            for task in done:
                problem = task.exception()
                if problem is None:
                    return task.result()
                problems.append(problem)
        return None

    try:
        for model, after in order:
            if answer := await first_good(started + after):
                return answer
            running.add(asyncio.create_task(_ask(model, question)))
        if answer := await first_good(None):
            return answer
    finally:
        await _stop(running)
    raise _explain(problems)


async def ask[Answer: BaseModel](question: Question[Answer], *, light: bool = False) -> Answer:
    """Asks until there is a good answer, and waits when the free limit of a minute is reached.

    `light` is for simple work, so that the best models are left for the hard parts.
    """
    attempts = LIGHT if light else CAREFUL
    for wait in LIMIT_WAITS_S:
        try:
            return await _in_turn(question, attempts)
        except ServiceProblem as problem:
            used_up = not any(_available(model) for model, _ in attempts)
            if problem.code not in ("limit", "unavailable") or used_up:
                raise
            await asyncio.sleep(wait if problem.code == "limit" else BUSY_WAIT_S)
    return await _in_turn(question, attempts)


async def ask_both[Answer: BaseModel](question: Question[Answer]) -> list[Answer]:
    """Asks two models the same thing and returns every good answer, at least one.

    They notice different things, so this is for work where nothing should be missed.
    """
    models = [model for model in PAIR if _available(model)] if _key() else []
    if not models:
        return [await ask(question)]
    meter.get().requests += 1
    tasks = [asyncio.create_task(_ask(model, question)) for model in models]
    try:
        waiting: set[asyncio.Task[Answer]] = set(tasks)
        while waiting and not any(t.done() and t.exception() is None for t in tasks):
            _, waiting = await asyncio.wait(waiting, return_when=asyncio.FIRST_COMPLETED)
        if waiting:
            await asyncio.wait(waiting, timeout=GRACE_S)
    finally:
        await _stop({t for t in tasks if not t.done()})
    finished = [t for t in tasks if not t.cancelled()]
    # Always in the same order, so that the same answers give the same report.
    if good := [t.result() for t in finished if t.exception() is None]:
        return good
    problem = _explain([p for t in finished if (p := t.exception())])
    if problem.code == "bad_key":
        raise problem
    return [await ask(question)]
