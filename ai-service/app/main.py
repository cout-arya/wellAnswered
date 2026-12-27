"""Writes the reports and the mentor's lessons for WellAnswered.

The website does everything else: it knows who is signed in, holds the database and
shows the pages. This service gets text and numbers, never a name, and keeps nothing.
"""

import hmac
import logging
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app import gemini
from app.contract import LessonReply, LessonRequest, ReportReply, ReportRequest, ReviewReply, ReviewRequest, Used
from app.gemini import Meter, ServiceProblem, meter
from app.graphs.lesson import write_lesson
from app.graphs.report import make_report
from app.graphs.review import review_interview

logging.basicConfig(level=logging.WARNING)

STATUS = {"not_connected": 503, "bad_key": 502, "limit": 429, "unavailable": 502}


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    yield
    await gemini.close()


# The pages that describe the routes stay off, because only the website calls them.
app = FastAPI(title="WellAnswered AI", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


async def only_the_website(x_service_key: Annotated[str, Header()] = "") -> None:
    """Every call carries a secret that only the website knows."""
    wanted = os.environ.get("AI_SERVICE_KEY", "").strip()
    if not wanted:
        raise HTTPException(503, "AI_SERVICE_KEY is not set.")
    if not hmac.compare_digest(x_service_key.encode(), wanted.encode()):
        raise HTTPException(401, "Wrong key.")


async def count_use(request: Request) -> Meter:
    """Counts what this request asks of Gemini. The count is also there when it fails."""
    counted = Meter()
    request.state.meter = counted
    meter.set(counted)
    return counted


Allowed = Depends(only_the_website)
Counted = Annotated[Meter, Depends(count_use)]


def used(counted: Meter) -> Used:
    return Used(requests=counted.requests, models=dict(counted.models))


@app.exception_handler(ServiceProblem)
async def service_problem(request: Request, problem: ServiceProblem) -> JSONResponse:
    counted = used(request.state.meter).model_dump(by_alias=True)
    content = {"code": problem.code, "message": problem.message, "used": counted}
    return JSONResponse(content, STATUS[problem.code])


@app.exception_handler(RequestValidationError)
async def wrong_shape(_: Request, error: RequestValidationError) -> JSONResponse:
    """Names the fields that are wrong, but never what they hold, because that may be personal."""
    fields = sorted({".".join(str(part) for part in problem["loc"][1:]) for problem in error.errors()})
    return JSONResponse(
        {"code": "wrong_shape", "message": "The request has another shape.", "fields": fields[:20]}, 422
    )


@app.get("/health")
async def health() -> dict[str, bool]:
    """Says that the service is running."""
    return {"ok": True}


@app.get("/ready", dependencies=[Allowed])
async def ready() -> dict[str, bool]:
    """Says that it can really work: the website has the right key, and there is one for Gemini."""
    if not gemini.connected():
        raise HTTPException(503, "GEMINI_API_KEY is not set.")
    return {"ready": True}


@app.post("/reports", dependencies=[Allowed])
async def reports(about: ReportRequest, counted: Counted) -> ReportReply:
    """Everything about one finished talk or interview."""
    return ReportReply(report=await make_report(about.turns, about.interview), used=used(counted))


@app.post("/reviews", dependencies=[Allowed])
async def reviews(about: ReviewRequest, counted: Counted) -> ReviewReply:
    """Only the answer, for three timed rounds of the same question."""
    review = await review_interview(about.turns, about.interview, wants_fixes=False)
    return ReviewReply(review=review, used=used(counted))


@app.post("/lessons", dependencies=[Allowed])
async def lessons(about: LessonRequest, counted: Counted) -> LessonReply:
    """The mentor's lesson. It comes later, because it needs the pronunciation results."""
    return LessonReply(lesson=await write_lesson(about), used=used(counted))
