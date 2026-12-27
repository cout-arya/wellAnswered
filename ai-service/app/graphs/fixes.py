"""Chooses up to three changes that would help most in the next interview.

choose -> does a fix quote the learner's real words? -> done
   ^                        |
   +------- no, once -------+
"""

from typing import Literal, TypedDict

from langgraph.graph import START, StateGraph

from app.answers import Advice
from app.checks import check_fixes
from app.contract import Fix, Turn
from app.gemini import Question, ask
from app.prompts import interview as prompts

#: The first try, and one more. This is what stops the loop.
MOST_TRIES = 2


class State(TypedDict, total=False):
    script: str
    turns: list[Turn]
    tries: int
    wanted: int
    fixes: list[Fix]
    strengths: list[str]


async def choose(state: State) -> State:
    advice = await ask(Question(prompts.FIXES, state["script"], Advice, thinking="low"))
    return {
        "tries": state.get("tries", 0) + 1,
        "wanted": len(advice.fixes),
        "fixes": check_fixes(advice.fixes, state["turns"]),
        "strengths": advice.strengths,
    }


def next_step(state: State) -> Literal["choose", "__end__"]:
    """Asks once more when the AI gave advice, but none of it quotes real words."""
    every_quote_was_wrong = state["wanted"] and not state["fixes"]
    return "choose" if every_quote_was_wrong and state["tries"] < MOST_TRIES else "__end__"


_graph = StateGraph(State)
_graph.add_node("choose", choose)
_graph.add_edge(START, "choose")
_graph.add_conditional_edges("choose", next_step)
graph = _graph.compile()


async def choose_fixes(script: str, turns: list[Turn]) -> tuple[list[Fix], list[str]]:
    done = await graph.ainvoke({"script": script, "turns": turns})
    return done["fixes"], done["strengths"]
