# For developers

[Back to the front page](../README.md)

How the app is tested and put online, and where things are.

## Commands and files

| Command | What it does |
| --- | --- |
| `npm test` | Tests scoring, reviews, puzzles, sign-in and saved progress |
| `npm run test:browser` | Runs the app in Chrome, with and without accounts, and checks every page for weak contrast and missing names |
| `npm run db:setup` | Creates or updates the database tables |
| `npm run typecheck` | Checks types |
| `npm run lint` | Checks code style |

On every push, [GitHub Actions](../.github/workflows/checks.yml) runs all of these. It
also tests the Python service, alone and together with the website. It starts the
Docker images, looks for packages with known security holes, and looks for keys in the
whole Git history.

| Path | Purpose |
| --- | --- |
| `src/lib/words.ts` | Word pairs and reading order |
| `src/lib/drills.ts` | Trainer phrases and sentences, with S and SH marked |
| `src/lib/review.ts` | Daily session and review dates |
| `src/lib/speech/classify.ts` | Turns Azure scores into clear, swapped or unsure |
| `src/lib/speech/gate.ts` | Pass and fail rules |
| `src/lib/speech/hiss.ts` | Backup check that runs in the browser |
| `src/lib/speech/azure.ts` | Scores pronunciation with Azure |
| `src/app/api/drills/[id]/score` | Scoring route for words, phrases and sentences |
| `src/app/api/drills/[id]/audio` | Model voice |
| `src/components/sound-trainer` | The trainer page |
| `src/components/sound-test` | The test page |
| `src/lib/accounts` | Settings, Google sign-in and the current user |
| `src/lib/speech/metrics.ts` | Counts pace, pauses, fillers and repeats |
| `src/lib/talk`, `src/lib/ai/talk.ts` | Topics, saving talks, and the partner's rules |
| `src/lib/ai/report.ts`, `src/lib/talk/report.ts` | Finds and marks mistakes, and works out levels |
| `src/lib/ai/lesson.ts` | The mentor's lesson |
| `src/components/talk` | The conversation screen and report |
| `src/lib/interview/plan.ts` | Interviewers, question planning and the rules for follow-ups |
| `src/lib/interview/store.ts` | Saves interviews, new tries and rounds |
| `src/lib/ai/interview.ts`, `src/lib/ai/review-answers.ts` | The interviewer, and feedback with a fact check |
| `src/components/interview` | The video call, rounds and stories |
| `src/lib/speech/lips.ts`, `src/lib/interview/mouth.ts` | A voice that also tells how the mouth moves, and the picture for each sound |
| `src/components/interview/face-painter.ts` | Moves an interviewer's face from ready pictures in `public/interviewers`, with no AI at that moment |
| `src/lib/quests` | Quests, streak, points and badges, worked out from each day |
| `src/lib/interview/countdown.ts`, `src/lib/today-store.ts` | Days until the interview, and what to do now |
| `src/lib/trends.ts`, `src/lib/trends-store.ts` | Speaking numbers over time, and what to work on next |
| `src/components/look`, `src/app/globals.css` | The drawings, colours, typefaces and page tops |
| `src/components/shell` | The menu, the footer, and pages that are only a message |
| `src/components/settings`, `src/components/preferences.ts` | Settings, and the choices that are kept in the browser |
| `src/lib/accounts/my-data.ts` | The copy of a learner's data. A new table must be added here |
| `src/lib/usage` | Counts what each person and service uses, and the daily limits |
| `src/lib/activity.ts` | Counts what was done on each day |
| `src/lib/puzzles` | Puzzles for everyone, puzzles from mistakes, and how a set is chosen |
| `src/lib/ai/write-puzzles.ts` | Writes new puzzles and checks them |
| `src/lib/baseline.ts`, `src/lib/baseline-store.ts` | Baseline steps, measures and saving |
| `src/lib/ai` | Gemini requests, with every reply checked |
| `ai-service` | The Python service that makes reports and lessons |
| `src/lib/ai/make-reports.ts`, `src/lib/ai/service.ts` | Chooses who makes a report, and calls the Python service |
| `src/lib/contacts.ts` | Removes contact details from a resume |
| `src/lib/progress.ts` | Reads and saves progress in the database |
| `prisma/schema.prisma` | The database tables |
| `Dockerfile`, `compose.yaml` | The image, and the app with its own database and the Python service |
| `.github/workflows/checks.yml` | What runs on every push |
| `.github/workflows/new-version.yml`, `src/app/api/ready` | The test before people see a new version |
| `backup` | The nightly backup, and how to restore one |
| `src/app/(site)`, `src/app/(practice)` | Public pages, and pages that need sign-in |

The tests use their own temporary Postgres and
stand-ins for the outside services, so they never touch your data.

The Azure routes need sign-in once accounts are on. Online, they stay off until
then, so nobody else can use your Azure allowance.

## The database

The most important tables. Each one also belongs to a learner, and deleting the
account deletes them all. [schema.prisma](../prisma/schema.prisma) has every table.

```mermaid
erDiagram
  Conversation ||--o{ Turn : "has lines"
  Conversation ||--o{ Correction : "has mistakes"
  Correction ||--o{ Puzzle : "becomes"
  Conversation ||--o{ Attempt : "answers tried again"
  RoundSet ||--o{ Attempt : "three timed answers"
  Baseline ||--o{ Attempt : "starting test"
  Story |o--o{ RoundSet : "can be practised"
  Conversation {
    string kind "talk or interview"
    string partner
    json report
    json lesson
  }
  Turn {
    string speaker "partner or learner"
    string text
    int speechMs
    int longPauses
  }
  Correction {
    string said
    string better
    string reason
  }
  Puzzle {
    string text
    string answer
  }
  Attempt {
    string transcript
    int speechMs
  }
```

## How it runs online

The app runs on Vercel in Singapore, next to its Neon database.

1. A push to `main` starts the checks on GitHub, and Vercel builds the new version.
   The build updates the database first, so updates must also suit the old version.
2. Vercel then keeps the new version private. GitHub opens it and asks `/api/ready`
   whether every key, the database and the Python service work.
3. People get the new version only when all of this has passed. Otherwise they stay
   on the old one, so a broken version never reaches them.

The Python service runs in the same project, but has no address of its own. Only the
website can call it. It is used when `AI_SERVICE_KEY` is set, and removing that key is
the way back.

Every night a [backup](../backup/backup.sh) is made. It counts only after it has been
restored into an empty database as a test. It is then locked with a password and
kept for 30 days in a second, private repository.

Every page allows scripts, pictures and sound from the app itself only, and no other
site can show the app inside a frame. See [next.config.ts](../next.config.ts).
