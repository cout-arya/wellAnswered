"""Small, exact checks on text. No AI is used here, so the result is always the same."""

import math
import re
from collections import Counter
from collections.abc import Iterable

import regex

SMALL = (
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen "
    "seventeen eighteen nineteen"
).split()
TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split()
BIG = {"hundred": 100, "thousand": 1000, "lakh": 100_000, "million": 1_000_000, "crore": 10_000_000}

COMMON = set(
    (
        "about after again also always because before being could does doing down each even every from have having "
        "here home into itself just know like made make making many more most much myself never okay only other over "
        "people really same should some something such than that their them then there these they thing things think "
        "this those time today very want well were what when where which while will with would your yours yeah"
    ).split()
)


def plain_text(text: str) -> str:
    """Text in one plain form, for finding duplicates and checking quotes."""
    return regex.sub(r"[^\p{L}\p{N}]+", " ", text.lower()).strip()


def half_up(value: float) -> int:
    """Rounds 2.5 to 3, as people expect. Python's own round gives 2."""
    return math.floor(value + 0.5)


def shown(value: float) -> str:
    """7.0 is written as 7, and 7.5 as 7.5."""
    return str(int(value)) if value == int(value) else str(value)


def sentences_in(text: str) -> list[str]:
    return [part for part in re.split(r"(?<=[.!?…])\s+", text.strip()) if part]


def numbers_in(text: str) -> list[float]:
    """Every number in a text, written as digits or as words."""
    words = re.findall(r"[0-9]+(?:\.[0-9]+)?|[a-z]+", re.sub(r"([0-9]),(?=[0-9])", r"\1", text.lower()))
    found: list[float] = []
    total: float = 0
    current: float | None = None

    def close() -> None:
        nonlocal total, current
        if current is not None:
            found.append(total + current)
        total, current = 0, None

    for word in words:
        if word[0].isdigit():
            close()
            current = float(word)
        elif word in TENS:
            if current is not None and current % 100 != 0:
                close()
            current = (current or 0) + (TENS.index(word) + 2) * 10
        elif word in SMALL:
            small = SMALL.index(word)
            # "two hundred five" and "twenty five" go on. "two three" starts again.
            if current is not None and not (current % 100 == 0 or (small < 10 and current % 10 == 0)):
                close()
            current = (current or 0) + small
        elif word in BIG and current is not None:
            if word == "hundred":
                current *= 100
            else:
                total += current * BIG[word]
                current = 0
        elif word != "and" or current is None:
            close()
    close()
    return found


def without_invented_numbers(text: str, sources: Iterable[str]) -> str:
    """Removes sentences with a number that is in none of the sources.

    A made-up number in a practised answer would be a lie in a real interview.
    """
    known = {number for source in sources for number in numbers_in(source)}
    # "One" is mostly just a word, as in "one of my friends".
    return " ".join(s for s in sentences_in(text) if all(n <= 1 or n in known for n in numbers_in(s)))


def overused(lines: Iterable[str]) -> list[tuple[str, int]]:
    """Words of four letters or more that were said at least three times."""
    counts = Counter(
        word
        for line in lines
        for word in plain_text(line).split(" ")
        if len(word) >= 4 and word not in COMMON and not re.search(r"[0-9]", word)
    )
    # Sorting keeps the order in which words were first said, when counts are equal.
    often = [(word, count) for word, count in counts.items() if count >= 3]
    return sorted(often, key=lambda pair: -pair[1])[:5]
