<div align="center">

# WellAnswered

**Talk in interviews like you talk to friends.**

Practise spoken English with an AI partner, face an AI interviewer,<br>
and learn exactly what to say better next time.

[![Checks](https://github.com/cout-arya/wellAnswered/actions/workflows/checks.yml/badge.svg)](https://github.com/cout-arya/wellAnswered/actions/workflows/checks.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-1c1f3b)
![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.12-1c1f3b)
![LangGraph](https://img.shields.io/badge/LangGraph-1.3-1c1f3b)
![Postgres 18](https://img.shields.io/badge/Postgres-18-1c1f3b)

**[Open the live app](https://wellanswered-app.vercel.app)** &nbsp;·&nbsp; [Set it up](docs/setup.md) &nbsp;·&nbsp; [Use it](docs/guide.md) &nbsp;·&nbsp; [For developers](docs/development.md)

<a href="https://wellanswered-app.vercel.app"><img src="docs/pictures/home.png" alt="The home page: two people at one table, a friend on the left and an interviewer on the right" width="800"></a>

</div>

## Who it is for

WellAnswered is for students and working professionals who want to do well in
interviews:

- **English itself makes you nervous.** Start with friendly talk about your day.
  Nobody corrects you while you speak.
- **You speak fine with friends, but freeze in interviews.** Practise with a
  friendly, a strict and a technical interviewer.
- **You know your work, but can't explain it well.** Answer questions about your own
  resume and projects.

## What it does

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/pictures/talk.png" alt="A talk with Dev about food, with two ways to begin an answer">
      <h3>Talk to a friend</h3>
      Speak about simple topics. The microphone opens and closes by itself, and help is there when you are stuck.
    </td>
    <td width="50%" valign="top">
      <img src="docs/pictures/interview.png" alt="A video call with Nisha, an AI interviewer, at question 2 of 3">
      <h3>Meet an interviewer</h3>
      A video call with one of three interviewers, who ask about your resume and follow up on what you really said.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src="docs/pictures/report.png" alt="The top of an interview report, with two things to change first">
      <h3>Know what to change first</h3>
      Each report starts with your strengths and up to three changes. A mentor explains it aloud.
    </td>
    <td valign="top">
      <img src="docs/pictures/mistakes.png" alt="A list of grammar mistakes, each with a better version and a reason">
      <h3>Understand every mistake</h3>
      See what you said, a better way to say it, and why. You can also hear it.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src="docs/pictures/puzzles.png" alt="A puzzle that asks to build a better sentence from the learner's own mistake">
      <h3>Practise your own mistakes</h3>
      They turn into short puzzles that come back until they are easy.
    </td>
    <td valign="top">
      <img src="docs/pictures/progress.png" alt="Four charts: long pauses, fillers, speaking speed and mistakes">
      <h3>See yourself improve</h3>
      Pauses, fillers, speed and mistakes are counted from your recordings.
    </td>
  </tr>
</table>

It works just as well on a phone:

<p align="center">
  <img src="docs/pictures/phone-today.png" alt="Today's plan on a phone" width="23%">
  <img src="docs/pictures/phone-talk.png" alt="A talk on a phone" width="23%">
  <img src="docs/pictures/phone-report.png" alt="A report on a phone" width="23%">
  <img src="docs/pictures/phone-puzzles.png" alt="A puzzle on a phone" width="23%">
</p>

<p align="center"><sub>Real screens of the app, with a made-up learner.</sub></p>

## How it works

```mermaid
flowchart TB
  learner([Learner]) <-- voice --> web
  subgraph app [WellAnswered on Vercel]
    web["Website<br>Next.js"] -- "finished talk,<br>without your account" --> ai["Report service<br>FastAPI + LangGraph"]
  end
  web --> db[(Postgres)]
  web --> speech["Deepgram and Azure<br>speech to text, voices"]
  web -- "quick replies" --> gemini[Gemini]
  ai -- "reports, lessons" --> gemini
```

The website answers in a talk as fast as it can. A finished talk goes to a private
Python service, where many small AI jobs run at the same time and check each other.
[See how a report is made](ai-service/README.md).
On free plans, Google may use what you say. [Read about privacy](docs/privacy.md).

## What makes it reliable

- **Suggested answers are fact-checked.** Code removes numbers that you never said. A
  second AI check then looks for other made-up facts.
- **Only real mistakes.** The AI must quote your own words. A quote you never said is
  dropped.
- **Tested against known answers.** 12 made-up interviews and talks hold 68 planted
  mistakes. The saved reports mark something in every one of them.
- **Always a second model.** When one AI model is slow or used up, another one answers.
- **More than 300 tests** run on every push, together with checks for leaked keys and
  packages with known holes.
- **Safe updates and backups.** GitHub tests each new version online, and every nightly
  backup is restored once as a test.

## Built with

| Part | Tools |
| --- | --- |
| Website | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Report service | Python 3.12, FastAPI, LangGraph, Pydantic |
| Data and sign-in | Postgres on Neon, Prisma, Better Auth with Google |
| Speech and AI | Deepgram, Azure Speech, Google Gemini |
| Tests | Vitest, Playwright, pytest |
| Online | Vercel, Docker, GitHub Actions |

## Start it on your computer

You need [Node.js](https://nodejs.org) 26, and Chrome or Edge.

```
git clone https://github.com/cout-arya/wellAnswered.git
cd wellAnswered
npm install
npm run dev
```

Then open http://localhost:3000. Talks and interviews also need a database and some
free keys. [The setup guide](docs/setup.md) shows how to get each one, and how to start
everything with Docker.

## Read more

| Page | What you find there |
| --- | --- |
| [Set it up](docs/setup.md) | Every key, Docker, and the free limits |
| [Use the app](docs/guide.md) | Every page, and how to practise each day |
| [Privacy](docs/privacy.md) | What is saved, and what goes to other services |
| [For developers](docs/development.md) | Commands, how it goes online, and where things are |
| [The report service](ai-service/README.md) | How Python and LangGraph make a report |
