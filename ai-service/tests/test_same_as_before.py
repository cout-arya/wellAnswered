"""Compares this service with the TypeScript version that it replaced.

`recorded.json` holds real replies from Gemini to 10 made-up interviews and 2 talks.
`typescript.json` holds the reports that the old version made from these replies.
With the same replies, this service must ask exactly the same questions, letter for
letter, and must make exactly the same reports.
"""

import json
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import httpx
import pytest

from app.contract import LessonRequest, ReportRequest
from app.graphs.lesson import write_lesson
from app.graphs.report import make_report
from evals.cases import lesson_request, report_request
from evals.stand_in import StandIn, serve

EVALS = Path(__file__).parent.parent / "evals"
CASES = json.loads((EVALS / "cases.json").read_text("utf8"))
BEFORE = json.loads((EVALS / "typescript.json").read_text("utf8"))


@pytest.fixture
def recorded(monkeypatch: pytest.MonkeyPatch) -> Iterator[StandIn]:
    stand_in = StandIn()
    server = serve(stand_in)
    monkeypatch.setenv("GEMINI_URL", f"http://127.0.0.1:{server.server_port}")
    monkeypatch.setattr("app.gemini._client", httpx.AsyncClient())
    yield stand_in
    server.shutdown()


@pytest.mark.parametrize("case", [*CASES["interviews"], *CASES["talks"]], ids=lambda case: case["name"])
async def test_the_same_report_and_lesson(case: dict[str, Any], recorded: StandIn) -> None:
    before = BEFORE[case["name"]]
    asked = ReportRequest.model_validate(report_request(case))
    report = await make_report(asked.turns, asked.interview)
    now = report.model_dump(by_alias=True)
    assert now == before["report"]
    lesson = await write_lesson(LessonRequest.model_validate(lesson_request(case, now)))
    assert lesson.model_dump(by_alias=True) == before["lesson"]
    # A question with one other letter in it would not be in the recording.
    assert recorded.unknown == []
