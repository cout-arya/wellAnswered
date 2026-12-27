# WellAnswered

[![Checks](https://github.com/cout-arya/english-trainer/actions/workflows/checks.yml/badge.svg)](https://github.com/cout-arya/english-trainer/actions/workflows/checks.yml)

**Talk in interviews like you talk to friends.**

**Live at https://wellanswered-app.vercel.app.** Sign in with any Google
account.

This is not an English course for everyone. It is for college students and working
professionals who want to do well in interviews and speak easily in normal life.
It is for you if:

- **English itself makes you nervous.** Start with friendly talk about your day.
  Nobody corrects you while you speak.
- **You speak fine with friends, but freeze in interviews.** Practise with a
  friendly, a strict and a technical interviewer, then try any answer again.
- **You know your work, but get nervous explaining it in English.** Answer spoken
  questions about your own resume and projects.

## What is inside

- **Today** (`/today`): starts a talk with one tap. It shows three small quests for
  the day, a streak with a rest day, a weekly goal, and the days left until your
  interview.
- **Talk** (`/talk`): a spoken conversation with an AI partner about simple
  topics, with help when you are stuck.
- **Interviews** (`/interview`): a spoken interview with an AI interviewer who
  follows up on your answers. There are three styles: friendly HR, strict manager
  and technical lead. The report shows what to change first, and you can try any
  answer again.
- **Three rounds** (`/rounds`): the same answer in 2 minutes, 90 seconds and 60
  seconds, to speak with fewer pauses.
- **My stories** (`/stories`): tell a true story aloud and the app puts it in
  order: situation, action, result.
- **Puzzles** (`/puzzles`): sets of five short puzzles, some made from your own
  mistakes. The last one is said aloud.
- **Progress** (`/progress`): how your pauses, fillers, speed and mistakes have
  changed since you began, what to work on next, points and badges.
- **Reports** (`/reports`): every talk and interview is kept with a report. The top
  shows what to change first. Below it, you open what you want to study: grammar,
  vocabulary, pronunciation, confidence or the whole talk. An AI mentor explains
  it aloud like a lesson.
- **Questions** (`/questions`, under Interviews): 60 interview questions, plus
  questions written from your resume and target job.
- **Baseline test** (`/baseline`): four short recordings that give five starting
  numbers to improve on.
- **Profile** (`/profile`, `/welcome`): your goal, resume and job description.
- **Settings** (`/settings`): your account, what you have used today, and a small
  extra for S and SH.
- **Usage** (`/usage`, only for the owner): how much of each free service is used,
  who used it, and the daily limits for each person.

## Start the app

You need [Node.js](https://nodejs.org) 26, and Chrome or Edge.

1. Unzip the folder and open a terminal inside it.
2. Run `npm install`
3. Run `npm run dev`
4. Open http://localhost:3000 and allow the microphone.

The trainer needs Azure. In the sound test, you can record all 30 words first.

## Start it with Docker instead

With [Docker Desktop](https://www.docker.com/products/docker-desktop/) open, one
command starts the app with its own Postgres database and the Python service:

```
docker compose up --build
```

Then open http://localhost:3000. If that port is taken, set `APP_PORT` first. Keys
come from `.env.local`, except the database address, so nothing you try there
touches your online database. `docker compose down` stops it, and
`docker compose down -v` also deletes that database.

## Connect Azure Speech

1. Sign in at https://portal.azure.com
2. Create a **Speech** resource and choose the **Free F0** pricing tier.
3. Open the resource, then **Keys and Endpoint**.
4. Copy `.env.example` to a new file named `.env.local`.
5. Paste **KEY 1** and the **Location/Region** (for example `centralindia`).
6. Stop the app with Ctrl+C, then run `npm run dev` again.
7. If you recorded sound test words earlier, open the sound test and press
   **Score saved recordings**.

Never share the key, paste it into a chat or upload `.env.local` to GitHub.
Git already ignores that file.

## Set up accounts

Accounts switch on when all four settings in `.env.local` are filled in. If a
setting is missing from your file, copy its line from `.env.example`.

**1. Database**

1. Create a free project at https://neon.com
2. Open **Connect** and copy the connection string.
3. Paste it after `DATABASE_URL=`
4. Run `npm run db:setup` to create the tables.

**2. Google sign-in**

1. Open https://console.cloud.google.com and create a project.
2. Open **Google Auth Platform** and fill in the app name and your email. Choose
   **External** users, then add your own email as a test user.
3. Open **Clients**, create a client and choose **Web application**.
4. Under **Authorised redirect URIs**, add
   `http://localhost:3000/api/auth/callback/google`
5. Copy the client ID and client secret into `GOOGLE_CLIENT_ID=` and
   `GOOGLE_CLIENT_SECRET=`

**3. The last two settings**

1. `BETTER_AUTH_SECRET=` needs long random text. This command makes one:
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
2. `OWNER_EMAILS=` is optional. Your own Google email here opens the **Usage** page
   and has no daily limit.

Anyone with a Google account can sign in.

Restart the app and open http://localhost:3000/sign-in. Progress already saved in
that browser is copied to your account the first time you open the trainer.

## Connect Gemini and Deepgram

Talking, the baseline test and resume questions need an account and these two free
keys in `.env.local`:

1. `GEMINI_API_KEY=` from https://aistudio.google.com/apikey
2. `DEEPGRAM_API_KEY=` from https://console.deepgram.com

After an update that changes the database, run `npm run db:setup` again.

## Use the Python service (optional)

Reports and lessons can be made by a second app, written in Python with FastAPI and
LangGraph. Its [README](ai-service/README.md) shows how it works and how to start it.
Without it, the website makes them itself, with the same result.

## Talk every day

1. Open **Talk**, choose a partner and pick a topic.
2. Listen to the question, then speak. The microphone opens by itself, and closes
   when you stop for about 3 seconds. **I'm done** sends your answer sooner.
3. Stuck? Press **Help me start** for two ways to begin.
4. Press **End the talk**. The report takes about 10 to 20 seconds, and more on a
   slow connection.
5. Read what to change first, or press **Listen to Kavya**, the AI mentor. Then
   open one part of the report at a time.

Headphones help, because the microphone cannot then hear your partner.

## Practise an interview

1. Add your goal and resume in **Profile**, and create your questions.
2. Open **Interviews**, choose an interviewer, a type and a length.
3. Answer aloud. Your answer ends when you stop for 4 seconds, or when you press
   **I'm done**. You can say "Sorry, could you repeat that?"
4. In the report, read what to change first, then press **Try this answer again**.

Better answers use only facts from your answers, resume and stories. A "…" marks a
place where you should add your own fact. Always check that an answer is true
before you use it.

## Keep a daily habit

1. Open **Today** to see three quests: speak for 3 minutes, finish 5 puzzles, and
   one that changes every day.
2. A day counts for your streak when you speak, or finish a set of 5 puzzles. You
   can miss one day in any 7.
3. A puzzle you miss comes back the next day, then 3 and 7 days after you get it
   right.
4. At the end of a report, **Practise these mistakes as puzzles** uses only that
   talk or interview.
5. Add your interview date in **Profile > My goal**. Today then says how many
   practice interviews to do, and when to rest.

New puzzles about your mistakes are written by Gemini. Two models then solve each
one without seeing the answer, and it is used only if both agree. You get points
for speaking and practising, never for perfect grammar.

## Free limits

- Each person can speak for 20 minutes and make 300 requests a day. The owner has no
  limit, and can change these numbers on the **Usage** page. The owner is
  anyone in `OWNER_EMAILS`.
- Azure voices: 500,000 characters a month, about 125 talks with the whole lesson
  played. This usually runs out first.
- Gemini: the best models answer about 20 requests a day each. After that the app
  uses lighter ones, so reports can be a little less careful.
- Azure: 5 hours of pronunciation checks a month. In interviews, only the first
  answer to each question is checked.

## S and SH practice (optional)

Open it from **Settings**. A day has 8 short drills. A missed phrase returns the
next day, then 3 and 7 days later once you say it clearly.

## Take the sound test (optional)

1. Use a quiet room. Headphones make S and SH easier to hear.
2. Press **Record** and say the word once.
3. Listen, then choose the sound you **hear**, not the one you meant to say.
   If you can't decide, ask a friend who speaks clearly.
4. After 30 words, read the result and press **Download results**.

Azure passes when it is correct at least 85% of the time and marks no more than
10% of clear words as wrong. If it fails, the backup check may be used instead.

## Where your data goes

- Sound test recordings stay in this browser. Trainer recordings are kept only
  until the next phrase.
- Without an account, trainer progress is saved in this browser only.
- With an account, the database holds your name, email, sign-in records and
  progress. Google's access keys are not stored.
- Your resume is saved without your name, email, phone, links and address, as far
  as the app can find them. Check the saved text.
- Your talks, interviews, stories, saved resume, answer transcripts and mistakes are
  sent to Google Gemini as text. On its free plan, Google may use them to improve its
  products.
- What you say is sent to Deepgram, with its training option switched off.
  Azure checks your pronunciation. Recordings stay in your browser.
- **Settings > Delete my account** removes all of it.
- When Azure is connected, each recording is sent to Azure for scoring. The app
  does not save it on the server.
- The downloaded file has scores only.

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

Every night a [backup](backup/backup.sh) is made. It counts only after it has been
restored into an empty database as a test. It is then locked with a password and
kept for 30 days in a second, private repository.

Every page allows scripts, pictures and sound from the app itself only, and no other
site can show the app inside a frame. See [next.config.ts](next.config.ts).

## For developers

| Command | What it does |
| --- | --- |
| `npm test` | Tests scoring, reviews, puzzles, sign-in and saved progress |
| `npm run test:browser` | Runs the app in Chrome, with and without accounts |
| `npm run db:setup` | Creates or updates the database tables |
| `npm run typecheck` | Checks types |
| `npm run lint` | Checks code style |

On every push, [GitHub Actions](.github/workflows/checks.yml) runs all of these. It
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
| `src/lib/speech/azure.ts` | The only file that talks to Azure |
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
| `src/components/interview` | The interview room, rounds and stories |
| `src/lib/quests` | Quests, streak, points and badges, worked out from each day |
| `src/lib/interview/countdown.ts`, `src/lib/today-store.ts` | Days until the interview, and what to do now |
| `src/lib/trends.ts`, `src/lib/trends-store.ts` | Speaking numbers over time, and what to work on next |
| `src/components/look`, `src/app/globals.css` | The drawing, colours, typefaces and page tops |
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
