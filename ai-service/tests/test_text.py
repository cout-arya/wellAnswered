from app.text import half_up, numbers_in, overused, plain_text, sentences_in, shown, without_invented_numbers


def test_reads_numbers_in_digits_and_in_words() -> None:
    text = "two hundred test users, 1,200 orders, twenty-five days, 2.5 seconds and three thousand five hundred"
    assert numbers_in(text) == [200, 1200, 25, 2.5, 3500]
    assert numbers_in("one hundred and five, two three, two lakh rupees") == [105, 2, 3, 200_000]


def test_removes_sentences_with_a_number_nobody_mentioned() -> None:
    sources = ["It has two hundred users and takes 2.5 seconds."]
    text = "I built it for 200 users. We finished two days later. It took 2.5 seconds. In the end, …"
    assert without_invented_numbers(text, sources) == "I built it for 200 users. It took 2.5 seconds. In the end, …"
    assert without_invented_numbers("One of my friends helped.", []) == "One of my friends helped."


def test_splits_sentences_and_keeps_unfinished_ones() -> None:
    assert sentences_in("  I did it. Why? In the end, … Then ") == ["I did it.", "Why?", "In the end, …", "Then"]
    assert sentences_in("   ") == []


def test_finds_words_used_too_often_but_not_common_ones() -> None:
    lines = ["I love chicken and I love rice", "They would love that, they would, they would"]
    assert overused(lines) == [("love", 3)]


def test_writes_numbers_and_text_as_the_website_does() -> None:
    assert [half_up(n) for n in (0.5, 1.5, 2.5, 2.4)] == [1, 2, 3, 2]
    assert [shown(n) for n in (7.0, 7.5, 0)] == ["7", "7.5", "0"]
    assert plain_text("  Don’t, STOP — café №5! ") == "don t stop café 5"
