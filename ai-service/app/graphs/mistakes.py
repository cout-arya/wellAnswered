"""Finds every mistake in one small group of answers.

    look (two models) -> look again (one model)

The second look sees what was already found and searches only for what is missing.
"""

from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from app.answers import FoundMistake, MistakeList
from app.checks import join_mistakes
from app.contract import Mistake, Turn
from app.gemini import Question, ServiceProblem, ask, ask_both
from app.prompts import mistakes as prompts


class State(TypedDict, total=False):
    script: str
    spoken: list[Turn]
    lists: list[list[FoundMistake]]
    found: list[Mistake]


async def look(state: State) -> State:
    question = Question(prompts.MISTAKES, state["script"], MistakeList, thinking="medium")
    return {"lists": [answer.mistakes for answer in await ask_both(question)]}


async def look_again(state: State) -> State:
    spoken = state["spoken"]
    line = {turn.id: number for number, turn in enumerate(spoken, 1)}
    found = join_mistakes(state["lists"], spoken)
    already = "\n".join(f'L{line[m.turn_id or ""]}: "{m.said}"' for m in found) or "nothing"
    question = Question(prompts.MISTAKES, prompts.look_again(state["script"], already), MistakeList, thinking="medium")
    try:
        more = (await ask(question)).mistakes
    except ServiceProblem:
        # The report is still useful without the second look.
        more = []
    return {"found": join_mistakes([*state["lists"], more], spoken)}


_graph = StateGraph(State)
_graph.add_node("look", look)
_graph.add_node("look_again", look_again)
_graph.add_edge(START, "look")
_graph.add_edge("look", "look_again")
_graph.add_edge("look_again", END)
graph = _graph.compile()


async def find_mistakes(script: str, spoken: list[Turn]) -> list[Mistake]:
    found: list[Mistake] = (await graph.ainvoke({"script": script, "spoken": spoken}))["found"]
    return found
