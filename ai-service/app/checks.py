"""Rules that decide what may stay in a report. They are code, so the AI cannot talk its way past them."""

import re
from collections.abc import Sequence
from dataclasses import dataclass

from app.answers import ChangedWords, FoundMistake, WantedFix
from app.contract import Change, Fix, Mistake, Spoken, Turn
from app.text import half_up, plain_text, shown

# Answers looked at together. Small groups get closer attention than large ones.
GROUP_ANSWERS = 6
GROUP_WORDS = 450


def group_answers(spoken: Sequence[Turn]) -> list[list[Turn]]:
    """Puts answers in groups. Long interview answers fill a group sooner."""
    groups: list[list[Turn]] = []
    words_in_last = 0
    for answer in spoken:
        words = len(re.split(r"\s+", answer.text))
        if groups and len(groups[-1]) < GROUP_ANSWERS and words_in_last + words <= GROUP_WORDS:
            groups[-1].append(answer)
            words_in_last += words
        else:
            groups.append([answer])
            words_in_last = words
    return groups


@dataclass(frozen=True)
class _Placed:
    """A mistake with the words of the answer that it covers."""

    line: int
    start: int
    end: int
    mistake: Mistake


def join_mistakes(lists: Sequence[Sequence[FoundMistake]], spoken: Sequence[Turn]) -> list[Mistake]:
    """Joins several lists of mistakes.

    A mistake must quote its own answer and change something. Two about the same
    words count once, and the first is kept.
    """
    found: list[_Placed] = []
    for item in (mistake for one_list in lists for mistake in one_list):
        said = plain_text(item.said)
        if not 1 <= item.line <= len(spoken) or not said or not item.better.strip() or not item.reason.strip():
            continue
        if plain_text(item.better) == said:
            continue
        turn = spoken[item.line - 1]
        text = f" {plain_text(turn.text)} "
        at = text.find(f" {said} ")
        if at < 0:
            continue
        start = len(text[: at + 1].split(" ")) - 2
        end = start + len(said.split(" "))
        if any(f.line == item.line and start < f.end and f.start < end for f in found):
            continue
        mistake = Mistake(
            turn_id=turn.id,
            kind=item.kind,
            rule=item.rule.strip()[:40],
            said=item.said.strip(),
            better=item.better.strip(),
            reason=item.reason.strip(),
        )
        found.append(_Placed(item.line, start, end, mistake))
    return [f.mistake for f in sorted(found, key=lambda f: (f.line, f.start))]


def check_changes(changes: Sequence[ChangedWords], said: str, natural: str) -> list[Change]:
    """Keeps explanations that quote both the learner and the natural way, so the two never disagree."""
    good: list[Change] = []
    for change in changes:
        before, after = plain_text(change.said), plain_text(change.better)
        quoted = before and f" {before} " in f" {plain_text(said)} " and f" {after} " in f" {plain_text(natural)} "
        known = any(plain_text(c.said) == before for c in good)
        if quoted and after and before != after and change.why.strip() and not known:
            good.append(Change(said=change.said.strip(), better=change.better.strip(), why=change.why.strip()))
    return good


def check_fixes(fixes: Sequence[WantedFix], turns: Sequence[Turn]) -> list[Fix]:
    """Keeps up to three fixes that quote the learner's own words about that question."""
    good: list[Fix] = []
    for fix in fixes:
        quote = plain_text(fix.quote)
        question = fix.question - 1
        said = [t.text for t in turns if t.speaker == "learner" and t.question == question]
        real = quote and any(f" {quote} " in f" {plain_text(text)} " for text in said)
        if real and fix.title.strip() and fix.why.strip():
            good.append(
                Fix(
                    question=question,
                    title=fix.title.strip()[:80],
                    quote=fix.quote.strip(),
                    why=fix.why.strip(),
                    instead=fix.instead.strip(),
                )
            )
    return good[:3]


def short_texts(texts: Sequence[str]) -> list[str]:
    return [short for text in texts if (short := text.strip()[:300])]


def weak_words(answers: Sequence[Spoken]) -> list[str]:
    """Unclear words from the whole talk, the least clear first."""
    lowest: dict[str, float] = {}
    for weak in (word for answer in answers if answer.sounds for word in answer.sounds.weak):
        lowest[weak.word] = min(weak.score, lowest.get(weak.word, 100))
    return sorted(lowest, key=lambda word: lowest[word])


@dataclass(frozen=True)
class ConfidenceCheck:
    name: str
    good: bool
    said: str
    aim: str


def confidence_checks(answers: Sequence[Spoken], main: Sequence[Spoken] | None = None) -> list[ConfidenceCheck]:
    """Four things in the voice that listeners take as confidence.

    They are counted from the recording, so nobody guesses how the learner felt.
    `main` holds the main answers of an interview, which should be longer than
    those in a talk.
    """
    time_ms = sum(a.speech_ms for a in answers)

    def per_minute(count: int) -> float:
        return count / (time_ms / 60_000) if time_ms > 0 else 0

    pauses = half_up(per_minute(sum(a.long_pauses for a in answers)) * 10) / 10
    extra = half_up(per_minute(sum(a.fillers + a.repeats for a in answers)) * 10) / 10
    speed = half_up(per_minute(sum(a.words for a in answers)))
    timed = answers if main is None else main
    length = half_up(sum(a.speech_ms for a in timed) / 1000 / max(1, len(timed)))
    checks = [
        ConfidenceCheck("Long pauses", pauses <= 3, f"{shown(pauses)} a minute", "3 a minute or fewer"),
        ConfidenceCheck("Fillers and repeated words", extra <= 3, f"{shown(extra)} a minute", "3 a minute or fewer"),
        ConfidenceCheck("Speaking speed", 100 <= speed <= 170, f"{speed} words a minute", "100 to 170 words a minute"),
    ]
    average = f"{length} seconds on average"
    if main is None:
        return [*checks, ConfidenceCheck("Answer length", length >= 12, average, "12 seconds or more")]
    return [*checks, ConfidenceCheck("Length of main answers", 45 <= length <= 105, average, "about 60 to 90 seconds")]
