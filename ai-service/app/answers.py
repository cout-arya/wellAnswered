"""What Gemini is asked to fill in. Its reply is refused when it has another shape."""

from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

from app.contract import Covered, Kind

# The largest whole number that JSON can carry exactly.
_SAFE = 9_007_199_254_740_991
Whole = Annotated[int, Field(ge=-_SAFE, le=_SAFE)]


class FoundMistake(BaseModel):
    line: Whole
    said: str
    better: str
    kind: Kind
    rule: str
    reason: str


class MistakeList(BaseModel):
    mistakes: list[FoundMistake]


class ChangedWords(BaseModel):
    said: str
    better: str
    why: str


class NaturalLine(BaseModel):
    line: Whole
    # Never shown. Writing it first makes the natural way more than a repair.
    repaired: str
    natural: str
    changes: list[ChangedWords]


class OtherWords(BaseModel):
    word: str
    instead: list[str]


class Overview(BaseModel):
    lines: list[NaturalLine]
    strengths: list[str]
    swaps: list[OtherWords]
    remember: list[str]


class ReviewedAnswer(BaseModel):
    question: Whole
    covered: Covered
    note: str
    stronger: str


class ReviewedAnswers(BaseModel):
    answers: list[ReviewedAnswer]


class WantedFix(BaseModel):
    question: Whole
    title: str
    quote: str
    why: str
    instead: str


class Advice(BaseModel):
    fixes: list[WantedFix]
    strengths: list[str]


class Invented(BaseModel):
    invented: list[Whole]


class Part(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1600)]


class Tip(BaseModel):
    word: str
    like: Annotated[str, Field(max_length=60)]
    tip: Annotated[str, Field(max_length=200)]


class WrittenLesson(BaseModel):
    parts: Annotated[list[Part], Field(min_length=3, max_length=11)]
    sounds: list[Tip]
