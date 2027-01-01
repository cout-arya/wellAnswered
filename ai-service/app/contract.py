"""The shape of everything that goes in and out. A wrong shape is refused before any work starts.

A name, an email address or a user id is never sent here.
"""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

Kind = Literal["grammar", "vocabulary", "sentence"]
Covered = Literal["fully", "partly", "no"]
Text = Annotated[str, Field(max_length=20_000)]
Count = Annotated[int, Field(ge=0)]


class Shape(BaseModel):
    """Names are written as in the website: `turnId` outside is `turn_id` here."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


# What the website sends


class Turn(Shape):
    id: str
    speaker: Literal["partner", "learner"]
    text: Text
    question: int | None = None


class Background(Shape):
    target_role: Text
    resume_text: Text
    job_description: Text


class Story(Shape):
    title: Text
    situation: Text
    action: Text
    result: Text


class Planned(Shape):
    type: str
    text: Text


class Interview(Shape):
    plan: Annotated[list[Planned], Field(min_length=1, max_length=20)]
    background: Background | None = None
    stories: Annotated[list[Story], Field(max_length=50)] = []


class ReportRequest(Shape):
    turns: Annotated[list[Turn], Field(min_length=1, max_length=200)]
    interview: Interview | None = None


class ReviewRequest(Shape):
    """Three rounds of one answer: only the answer is looked at, not the English."""

    turns: Annotated[list[Turn], Field(min_length=1, max_length=20)]
    interview: Interview


class WeakWord(Shape):
    word: str
    score: float


class Sounds(Shape):
    weak: list[WeakWord]


class Spoken(Shape):
    """Counted from the recording by the website."""

    speech_ms: Annotated[float, Field(ge=0)]
    words: Count
    long_pauses: Count
    fillers: Count
    repeats: Count
    sounds: Sounds | None = None


class Mistake(Shape):
    turn_id: str | None = None
    kind: Kind
    rule: str
    said: Text
    better: Text
    reason: Text


class Change(Shape):
    """One part of an answer that the natural way says better, and why."""

    said: Text
    better: Text
    why: Text


class Swap(Shape):
    word: str
    count: Count
    instead: list[str]


class Fix(Shape):
    question: int
    title: str
    quote: Text
    why: Text
    instead: Text


class LessonInterview(Shape):
    plan: Annotated[list[Planned], Field(min_length=1, max_length=20)]
    fixes: list[Fix]
    main: list[Spoken]


class LessonRequest(Shape):
    strengths: Text
    mistakes: Annotated[list[Mistake], Field(max_length=500)]
    swaps: list[Swap]
    answers: Annotated[list[Spoken], Field(max_length=200)]
    interview: LessonInterview | None = None


# What the website gets back


class Used(Shape):
    """How much was asked of Gemini, for the daily limits and the usage page."""

    requests: int
    models: dict[str, int]


class AnswerReview(Shape):
    covered: Covered
    note: str
    stronger: str


class InterviewReview(Shape):
    answers: dict[str, AnswerReview]
    fixes: list[Fix]
    strengths: list[str]


class Report(Shape):
    mistakes: list[Mistake]
    natural: dict[str, str]
    changes: dict[str, list[Change]]
    strengths: list[str]
    swaps: list[Swap]
    remember: list[str]
    interview: InterviewReview | None


class LessonPart(Shape):
    title: str
    text: str


class SoundTip(Shape):
    word: str
    like: str
    tip: str


class Lesson(Shape):
    parts: list[LessonPart]
    sounds: list[SoundTip]


class ReportReply(Shape):
    report: Report
    used: Used


class ReviewReply(Shape):
    review: InterviewReview
    used: Used


class LessonReply(Shape):
    lesson: Lesson
    used: Used
