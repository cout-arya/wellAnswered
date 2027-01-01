# The report service

Writes the report after a talk or an interview, and the lesson that the mentor
speaks. It is a small [FastAPI](https://fastapi.tiangolo.com) app, and
[LangGraph](https://docs.langchain.com/oss/python/langgraph/overview) puts its jobs
in order.

The website does everything else. It knows who is signed in, holds the database and
shows the pages. This service gets text and numbers, never a name or an email
address, and keeps nothing.

## How a report is made

```mermaid
flowchart LR
  talk([Talk]) --> split[Split into small groups]
  split --> look
  split --> review
  subgraph correct [Correct each group]
    look[Two models look for mistakes] --> again[One looks again for what is missing]
    again --> rewrite[Say each answer better, and explain each change]
  end
  subgraph review [Review the interview]
    answers[Review every 3 questions] --> facts[Check the facts]
    fixes[Choose up to 3 fixes] -- "every quote was wrong: ask once more" --> fixes
    fixes --> facts
  end
  rewrite --> report([Report])
  facts --> report
```

- **Many jobs run at the same time.** A report asks Gemini 8 to 13 times, and one
  after the other that would take more than a minute.
- **Each chain has its own small graph.** LangGraph starts the next step only when
  every job of the step before is done. In one large graph, a quick chain would wait
  for the slowest one.
- **The advice agrees with itself.** An answer is rewritten only after its mistakes are
  known, so the better way fixes all of them. Each change comes with its reason, and a
  reason is kept only if its words are really in the answer and in the better way.
- **Code has the last word.** The AI must quote the learner's real words. A quote that
  was never said is dropped, two mistakes about the same words count once, and a
  number that the learner never mentioned is removed. A second question to the AI then
  looks for facts that were made up.
- **Slow models do not hold up a report.** The free service sometimes stalls, so
  another model is asked after some seconds, and the first good answer is used.

## Routes

| Route | What it does |
| --- | --- |
| `POST /reports` | Mistakes, natural answers and, for an interview, feedback on each answer |
| `POST /reviews` | Feedback on one answer, for three timed rounds |
| `POST /lessons` | The mentor's lesson. It comes later, because it needs the pronunciation results |
| `GET /ready` | Whether the key is right and Gemini is connected |
| `GET /health` | Whether the service runs |

All but `/health` need the secret `x-service-key`. Every reply also says how often
Gemini was asked, because the website counts that for the daily limits. Nothing that
a learner said is written to the log.

## Start it

You need [uv](https://docs.astral.sh/uv/). Choose any long random text as the key,
and add these two lines to `.env.local` of the website:

```
AI_SERVICE_URL=http://127.0.0.1:8000
AI_SERVICE_KEY=your-random-text
```

Then run this here, and start the website as usual:

```
uv run --env-file ../.env.local uvicorn app.main:app --port 8000
```

Without these two lines, the website makes the reports itself. So removing the key is
also the way back when something is wrong with this service.

## Test it

```
uv run pytest
uv run mypy app
uv run ruff check .
```

`evals` holds 10 made-up interviews and 2 talks with 68 planted mistakes, real replies
from Gemini, and the reports that the TypeScript version made from them. The tests
compare both versions: with the same replies, this service must ask the same questions,
letter for letter, and make the same reports. No test asks the real Gemini.

To test the website and this service together, start both of these here:

```
uv run python evals/stand_in.py replay --port 3298
GEMINI_URL=http://127.0.0.1:3298 GEMINI_API_KEY=x AI_SERVICE_KEY=x uv run uvicorn app.main:app
```

and then run this in the folder of the website:

```
AI_SERVICE_URL=http://127.0.0.1:8000 AI_SERVICE_KEY=x npx vitest run tests/both-parts.test.ts
```

After a change to the rules in `app/prompts`, record new replies and measure again:

```
uv run python evals/stand_in.py record
uv run python evals/score.py http://127.0.0.1:8000 --show
```

## Where things are

| Path | Purpose |
| --- | --- |
| `app/main.py` | The routes, the key and the error messages |
| `app/contract.py` | The shape of everything that goes in and out |
| `app/graphs` | The order of the work |
| `app/checks.py`, `app/text.py` | The rules in code: quotes, numbers and duplicates |
| `app/gemini.py`, `app/models.json` | Asks Gemini. The website reads the same list of models |
| `app/prompts`, `app/answers.py` | What the AI is told, and what it must fill in |
