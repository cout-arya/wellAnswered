"""Looks at what the learner said in an interview, apart from their English.

    review answers (one job for every 3 questions) --+
                                                     +--> check the facts -> done
    choose fixes ------------------------------------+

Everything the AI suggests to say is checked before it is shown. The learner will
say it in a real interview, so an invented fact would make them lie.
"""

import operator
from typing import Annotated, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.types import Send

from app.answers import Invented, ReviewedAnswer, ReviewedAnswers
from app.checks import short_texts
from app.contract import AnswerReview, Background, Fix, Interview, InterviewReview, Planned, Turn
from app.gemini import Question, ask
from app.graphs.fixes import choose_fixes
from app.prompts import interview as prompts
from app.text import sentences_in, without_invented_numbers

# Questions reviewed together. Short requests come back sooner and more reliably.
GROUP = 3


class AskedQuestion(TypedDict):
    number: int
    text: str


class Group(TypedDict):
    known: str
    group: list[AskedQuestion]


class State(TypedDict, total=False):
    turns: list[Turn]
    interview: Interview
    wants_fixes: bool
    known: str
    asked: list[AskedQuestion]
    # Several jobs add to this at the same time, so their lists are joined.
    reviewed: Annotated[list[ReviewedAnswer], operator.add]
    fixes: list[Fix]
    strengths: list[str]
    review: InterviewReview


def what_is_known(interview: Interview) -> str:
    """What the learner has told the app about themselves. Better answers use only this."""
    about = interview.background or Background(target_role="not given", resume_text="", job_description="")
    stories = "\n".join(f"{s.title}: {s.situation} {s.action} {s.result}" for s in interview.stories)[:5000]
    return "\n\n".join(
        [
            f"TARGET JOB\n{about.target_role}. {about.job_description[:1500]}",
            f"RESUME\n{about.resume_text[:6000] or 'not given'}",
            f"THEIR TRUE STORIES\n{stories or 'none'}",
        ]
    )


def questions_asked(plan: list[Planned], turns: list[Turn]) -> list[AskedQuestion]:
    """Each question that was reached, with everything that was said about it."""
    asked: list[AskedQuestion] = []
    for number, planned in enumerate(plan):
        here = [t for t in turns if t.question == number]
        if not any(t.speaker == "learner" for t in here):
            continue
        # The first line also holds a greeting or a reaction, so the plan's words are used.
        rest = here[1:] if here[0].speaker == "partner" else here
        said = "\n".join(f"{'ANSWER' if t.speaker == 'learner' else 'INTERVIEWER'}: {t.text}" for t in rest)
        asked.append({"number": number, "text": f"QUESTION {number + 1} ({planned.type}): {planned.text}\n{said}"})
    return asked


def script(asked: list[AskedQuestion]) -> str:
    return "\n\n".join(a["text"] for a in asked)


def prepare(state: State) -> State:
    interview = state["interview"]
    return {"known": what_is_known(interview), "asked": questions_asked(interview.plan, state["turns"])}


def start_jobs(state: State) -> list[Send]:
    asked = state["asked"]
    groups = [asked[i : i + GROUP] for i in range(0, len(asked), GROUP)]
    jobs = [Send("review_answers", Group(known=state["known"], group=group)) for group in groups]
    return [*jobs, Send("choose_fixes", state)]


async def review_answers(state: Group) -> State:
    question = Question(
        prompts.ANSWERS, f"{state['known']}\n\n{script(state['group'])}", ReviewedAnswers, thinking="low"
    )
    found = {review.question: review for review in reversed((await ask(question)).answers)}
    kept = [found.get(asked["number"] + 1) for asked in state["group"]]
    return {"reviewed": [review for review in kept if review and review.note.strip()]}


async def fixes(state: State) -> State:
    if not state["wants_fixes"]:
        return {"fixes": [], "strengths": []}
    asked = f"{state['known']}\n\nINTERVIEW\n{script(state['asked'])}"
    chosen, strengths = await choose_fixes(asked, state["turns"])
    return {"fixes": chosen, "strengths": strengths}


async def only_true(texts: list[str], sources: str) -> list[str]:
    """Takes out every sentence that says something the learner never told the app."""
    # Code removes made-up numbers first. The AI then judges everything else.
    sentences = [
        (at, sentence)
        for at, text in enumerate(texts)
        for sentence in sentences_in(without_invented_numbers(text, [sources]))
    ]
    if not sentences:
        return ["" for _ in texts]
    listed = "\n".join(f"{number}. {sentence}" for number, (_, sentence) in enumerate(sentences, 1))
    found = await ask(
        Question(prompts.FACT_CHECK, f"SOURCES\n{sources}\n\nSENTENCES\n{listed}", Invented, thinking="medium")
    )
    invented = set(found.invented)
    kept = [pair for number, pair in enumerate(sentences, 1) if number not in invented]
    return [" ".join(sentence for of, sentence in kept if of == at) for at in range(len(texts))]


async def check_facts(state: State) -> State:
    reviewed = sorted(state.get("reviewed", []), key=lambda review: review.question)
    chosen = state["fixes"]
    said = "\n".join(t.text for t in state["turns"] if t.speaker == "learner")
    texts = await only_true(
        [*(review.stronger for review in reviewed), *(fix.instead for fix in chosen)],
        f"{state['known']}\n\nWHAT THEY SAID\n{said}",
    )
    return {
        "review": InterviewReview(
            answers={
                str(review.question - 1): AnswerReview(covered=review.covered, note=review.note.strip(), stronger=text)
                for review, text in zip(reviewed, texts, strict=False)
            },
            fixes=[
                fix.model_copy(update={"instead": text})
                for fix, text in zip(chosen, texts[len(reviewed) :], strict=True)
            ],
            strengths=short_texts(state["strengths"])[:2],
        )
    }


_graph = StateGraph(State)
_graph.add_node("prepare", prepare)
_graph.add_node("review_answers", review_answers, input_schema=Group)
_graph.add_node("choose_fixes", fixes)
_graph.add_node("check_facts", check_facts)
_graph.add_edge(START, "prepare")
_graph.add_conditional_edges("prepare", start_jobs, ["review_answers", "choose_fixes"])
_graph.add_edge("review_answers", "check_facts")
_graph.add_edge("choose_fixes", "check_facts")
_graph.add_edge("check_facts", END)
graph = _graph.compile()


async def review_interview(turns: list[Turn], interview: Interview, *, wants_fixes: bool = True) -> InterviewReview:
    done = await graph.ainvoke({"turns": turns, "interview": interview, "wants_fixes": wants_fixes})
    review: InterviewReview = done["review"]
    return review
