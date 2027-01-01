from app.answers import ChangedWords, FoundMistake, WantedFix
from app.checks import check_changes, check_fixes, confidence_checks, group_answers, join_mistakes, weak_words
from app.contract import Spoken, Turn


def turn(id: str, text: str, question: int | None = None, speaker: str = "learner") -> Turn:
    return Turn.model_validate({"id": id, "speaker": speaker, "text": text, "question": question})


def found(said: str, better: str, line: int = 1, reason: str = "It is over now.") -> FoundMistake:
    return FoundMistake(line=line, said=said, better=better, kind="grammar", rule="past tense", reason=reason)


SPOKEN = [turn("a", "Yesterday I go there."), turn("b", "We was late, and we was tired.")]


def said(*lists: list[FoundMistake]) -> list[str]:
    return [f"{m.turn_id}: {m.said}" for m in join_mistakes(lists, SPOKEN)]


def test_drops_what_was_never_said_what_changes_nothing_and_lines_that_do_not_exist() -> None:
    wrong = [
        found("I went", "I go"),
        found("I go", "i go!"),
        found("I go", ""),
        found("I go", "I went", line=9),
        found("I go", "I went", line=0),
        found("I go", "I went", line=-1),
        found("I go", "I went", reason=" "),
        found("we was late", "we were late"),
    ]
    assert said(wrong) == []


def test_counts_two_about_the_same_words_once_and_puts_them_in_order() -> None:
    first = [found("we was late", "we were late", line=2)]
    second = [
        found("was late", "were late", line=2),
        found("I go there", "I went there"),
        found("we was tired", "we were tired", line=2),
    ]
    assert said(first, second) == ["a: I go there", "b: we was late", "b: we was tired"]


def test_keeps_only_explanations_that_quote_the_answer_and_its_natural_way() -> None:
    wanted = [
        ("I go", "I went", "It is over."),
        ("i go!", "went", "The same words again."),
        ("we go", "I went", "Never said."),
        ("there", "home", "Not in the natural way."),
        ("go", "went", " "),
        ("yesterday", "Yesterday", "Changes nothing."),
    ]
    changes = [ChangedWords(said=said, better=better, why=why) for said, better, why in wanted]
    kept = check_changes(changes, "Yesterday I go there.", "Yesterday I went there.")
    assert [(c.said, c.better, c.why) for c in kept] == [wanted[0]]


def test_keeps_only_fixes_that_quote_the_learner_about_that_question() -> None:
    turns = [turn("a", "I built it.", 0), turn("b", "We tested it well.", 1), turn("c", "Who built it?", 0, "partner")]

    def fix(quote: str, question: int, title: str = "Say more") -> WantedFix:
        return WantedFix(question=question, title=title, quote=quote, why="It matters.", instead=" I … ")

    fixes = [fix("I built it", 1), fix("tested it", 1), fix("who built", 1), fix("it well", 2), fix("I built", 1, " ")]
    assert [(f.question, f.quote, f.instead) for f in check_fixes(fixes, turns)] == [
        (0, "I built it", "I …"),
        (1, "it well", "I …"),
    ]
    assert len(check_fixes([fix("built it", 1)] * 5, turns)) == 3


def test_groups_answers_by_number_and_by_length() -> None:
    assert [len(g) for g in group_answers([turn(str(i), "Yes I do") for i in range(8)])] == [6, 2]
    assert [len(g) for g in group_answers([turn(str(i), "word " * 200) for i in range(3)])] == [2, 1]
    assert group_answers([]) == []


def spoken(**over: object) -> Spoken:
    usual = {"speech_ms": 30_000, "words": 60, "long_pauses": 1, "fillers": 0, "repeats": 0}
    return Spoken.model_validate({**usual, **over})


def test_checks_confidence_from_pauses_fillers_speed_and_length() -> None:
    assert all(c.good for c in confidence_checks([spoken()]))
    nervous = confidence_checks([spoken(speech_ms=10_000, words=8, long_pauses=2, fillers=1, repeats=1)])
    expected = ["12 a minute", "12 a minute", "48 words a minute", "10 seconds on average"]
    assert [c.said for c in nervous] == expected
    assert not any(c.good for c in nervous)
    main = confidence_checks([spoken(), spoken()], [spoken(speech_ms=70_000)])[-1]
    assert (main.name, main.good, main.said) == ("Length of main answers", True, "70 seconds on average")
    assert confidence_checks([], [])[0].said == "0 a minute"


def test_lists_unclear_words_once_the_least_clear_first() -> None:
    def heard(*words: tuple[str, int]) -> Spoken:
        return spoken(sounds={"weak": [{"word": word, "score": score} for word, score in words]})

    assert weak_words([heard(("sauce", 40), ("colour", 30)), spoken(), heard(("sauce", 20))]) == ["sauce", "colour"]
