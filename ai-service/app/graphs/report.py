"""Makes the whole report of a talk or an interview.

split into --+-> find mistakes, then rewrite naturally (one job for each group) --+--> build the report
small groups +-> review the interview (only for interviews) ---------------------+

The rewriting comes after the mistakes of its group, so that both give the same advice.
"""

import operator
from typing import Annotated, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.types import Send

from app.answers import Overview
from app.checks import check_changes, group_answers, short_texts
from app.contract import Change, Interview, InterviewReview, Mistake, Report, Swap, Turn
from app.gemini import Question, ask
from app.graphs.mistakes import find_mistakes
from app.graphs.review import review_interview
from app.prompts import mistakes as prompts
from app.text import overused, plain_text


class Job(TypedDict):
    number: int
    script: str
    spoken: list[Turn]
    often: list[tuple[str, int]]


class State(TypedDict, total=False):
    turns: list[Turn]
    interview: Interview | None
    jobs: list[Job]
    often: list[tuple[str, int]]
    # Many jobs add to these at the same time. The number puts them in order again.
    mistakes: Annotated[list[tuple[int, list[Mistake]]], operator.add]
    overviews: Annotated[list[tuple[int, Overview]], operator.add]
    review: InterviewReview | None
    report: Report


def split(state: State) -> State:
    """Small groups get closer attention, and short requests are more reliable."""
    turns = state["turns"]
    place = {turn.id: at for at, turn in enumerate(turns)}
    spoken = [turn for turn in turns if turn.speaker == "learner"]
    often = overused(turn.text for turn in spoken)
    jobs: list[Job] = []
    for number, mine in enumerate(group_answers(spoken)):
        line = {turn.id: at for at, turn in enumerate(mine, 1)}
        # Begins with the partner's line before the first answer, so that the answer makes sense.
        around = turns[max(0, place[mine[0].id] - 1) : place[mine[-1].id] + 1]
        # Two answers can follow each other. One that belongs to the group before is line 0, which is never marked.
        lines = [f"L{line.get(t.id, 0)}: {t.text}" if t.speaker == "learner" else f"PARTNER: {t.text}" for t in around]
        jobs.append({"number": number, "script": "TALK\n" + "\n".join(lines), "spoken": mine, "often": often})
    return {"jobs": jobs, "often": often}


def start_jobs(state: State) -> list[Send]:
    each_group = [Send("correct", job) for job in state["jobs"]]
    return [*each_group, Send("review_interview", state)] if state.get("interview") else each_group


async def correct(state: Job) -> State:
    """Finds the mistakes of one group, and then rewrites its answers with them."""
    number, script, spoken = state["number"], state["script"], state["spoken"]
    mistakes = await find_mistakes(script, spoken)
    line = {turn.id: at for at, turn in enumerate(spoken, 1)}
    found = "\n".join(f'L{line[m.turn_id or ""]}: "{m.said}" -> "{m.better}". {m.reason}' for m in mistakes) or "none"
    often = ", ".join(word for word, _ in state["often"]) or "none"
    question = Question(prompts.OVERVIEW, prompts.rewrite(script, found, often), Overview, thinking="low")
    return {"mistakes": [(number, mistakes)], "overviews": [(number, await ask(question, light=True))]}


async def review(state: State) -> State:
    interview = state["interview"]
    return {"review": await review_interview(state["turns"], interview) if interview else None}


def build(state: State) -> State:
    found = [mistake for _, some in sorted(state.get("mistakes", []), key=lambda m: m[0]) for mistake in some]
    overviews = sorted(state.get("overviews", []), key=lambda o: o[0])

    natural: dict[str, str] = {}
    changes: dict[str, list[Change]] = {}
    for number, overview in overviews:
        spoken = state["jobs"][number]["spoken"]
        for line in overview.lines:
            if not 1 <= line.line <= len(spoken) or not line.natural.strip():
                continue
            turn = spoken[line.line - 1]
            if turn.id not in natural:
                natural[turn.id] = line.natural.strip()
                changes[turn.id] = check_changes(line.changes, turn.text, line.natural)

    instead: dict[str, list[str]] = {}
    for swap in (swap for _, overview in overviews for swap in overview.swaps):
        instead.setdefault(plain_text(swap.word), swap.instead)
    swaps = [
        Swap(word=word, count=count, instead=good[:3])
        for word, count in state["often"]
        if (good := [other for other in short_texts(instead.get(word, [])) if plain_text(other) != word])
    ]
    return {
        "report": Report(
            mistakes=found,
            natural=natural,
            changes=changes,
            strengths=short_texts([s for _, o in overviews for s in o.strengths])[:2],
            swaps=swaps,
            remember=short_texts([r for _, o in overviews for r in o.remember])[-2:],
            interview=state.get("review"),
        )
    }


_graph = StateGraph(State)
_graph.add_node("split", split)
_graph.add_node("correct", correct, input_schema=Job)
_graph.add_node("review_interview", review)
_graph.add_node("build", build)
_graph.add_edge(START, "split")
_graph.add_conditional_edges("split", start_jobs, ["correct", "review_interview"])
_graph.add_edge("correct", "build")
_graph.add_edge("review_interview", "build")
_graph.add_edge("build", END)
graph = _graph.compile()


async def make_report(turns: list[Turn], interview: Interview | None) -> Report:
    report: Report = (await graph.ainvoke({"turns": turns, "interview": interview}))["report"]
    return report
