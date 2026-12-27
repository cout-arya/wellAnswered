"""Writes the lesson that Kavya, the mentor, speaks about a finished report.

gather -> write -> teach every unclear word -> done
"""

from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from app.answers import WrittenLesson
from app.checks import confidence_checks, weak_words
from app.contract import Lesson, LessonPart, LessonRequest, Mistake, SoundTip
from app.gemini import Question, ask
from app.prompts import lesson as prompts

# More would make the lesson too long.
MOST_WORDS = 8


class State(TypedDict, total=False):
    about: LessonRequest
    script: str
    weak: list[str]
    written: WrittenLesson
    lesson: Lesson


def gather(state: State) -> State:
    """Writes the report down in the way the AI reads it."""
    about = state["about"]
    interview = about.interview
    weak = weak_words(about.answers)[:MOST_WORDS]
    groups: dict[str, list[Mistake]] = {}
    for mistake in about.mistakes:
        groups.setdefault(f"{mistake.kind}: {mistake.rule or 'other'}", []).append(mistake)
    mistakes = "\n".join(
        f"{name}\n" + "\n".join(f'- said "{m.said}", better "{m.better}". {m.reason}' for m in items)
        for name, items in groups.items()
    )
    parts = ["REPORT", f"WHAT WENT WELL\n{about.strengths or 'They kept speaking until the end.'}"]
    if interview:
        advice = "\n".join(
            f'- {fix.title}. Question: "{interview.plan[fix.question].text}" They said "{fix.quote}". {fix.why}'
            + (f' Better: "{fix.instead}"' if fix.instead else "")
            for fix in interview.fixes
        )
        parts.append(f"ADVICE ON THE ANSWERS\n{advice or 'none'}")
    swaps = "\n".join(f"{s.word}, {s.count} times. Try: {', '.join(s.instead)}" for s in about.swaps)
    checks = "\n".join(
        f"{c.name}: {c.said}. {'Good.' if c.good else f'Aim for {c.aim}.'}"
        for c in confidence_checks(about.answers, interview.main if interview else None)
    )
    parts += [
        f"MISTAKES ({len(about.mistakes)})\n{mistakes or 'none'}",
        f"WORDS USED OFTEN\n{swaps or 'none'}",
        f"UNCLEAR WORDS\n{', '.join(weak) or 'none'}",
        f"FLUENCY AND CONFIDENCE\n{checks}",
    ]
    return {"weak": weak, "script": "\n\n".join(parts)}


async def write(state: State) -> State:
    rules = prompts.LESSON + prompts.INTERVIEW_LESSON if state["about"].interview else prompts.LESSON
    return {"written": await ask(Question(rules, state["script"], WrittenLesson, thinking="medium"))}


def teach_unclear_words(state: State) -> State:
    """The words to say clearly are always taught, even if the AI left them out."""
    weak, written = state["weak"], state["written"]
    parts = [LessonPart(title=part.title, text=part.text) for part in written.parts]
    taught = " ".join(part.text.lower() for part in parts)
    if weak and not any(word in taught for word in weak):
        words = [word[0].upper() + word[1:] for word in weak[:5]]
        practice = " ".join(f"{word}. {word}." for word in words)
        text = (
            "A few words were hard to hear clearly. Let us practise them together. Listen, then say each one after me, "
            f"slowly. {practice} Well done. You will find each word below, with a tip for your mouth, so you can "
            "practise it again."
        )
        parts.insert(-1, LessonPart(title="Words to say clearly", text=text))
    tips = {tip.word.lower().strip(): tip for tip in reversed(written.sounds)}
    sounds = [
        SoundTip(word=word, like=tips[word].like.strip(), tip=tips[word].tip.strip())
        if word in tips
        else SoundTip(word=word, like="", tip="")
        for word in weak
    ]
    return {"lesson": Lesson(parts=parts, sounds=sounds)}


_graph = StateGraph(State)
_graph.add_node("gather", gather)
_graph.add_node("write", write)
_graph.add_node("teach_unclear_words", teach_unclear_words)
_graph.add_edge(START, "gather")
_graph.add_edge("gather", "write")
_graph.add_edge("write", "teach_unclear_words")
_graph.add_edge("teach_unclear_words", END)
graph = _graph.compile()


async def write_lesson(about: LessonRequest) -> Lesson:
    lesson: Lesson = (await graph.ainvoke({"about": about}))["lesson"]
    return lesson
