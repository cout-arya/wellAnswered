"use client";

import { useEffect, useState, useTransition } from "react";
import { endTalk } from "@/app/talk-actions";
import type { Planned } from "@/lib/interview/plan";
import { ANSWER_FRAMES, TYPE_NAMES } from "@/lib/questions";
import type { TalkTurn } from "@/lib/talk/topics";
import { clock } from "../clock";
import { Icon } from "../look/icon";
import { Logo } from "../look/logo";
import { usePreference } from "../preferences";
import { Lines } from "../talk/lines";
import { SoundMeter } from "../talk/sound-meter";
import { useSpokenTurns, type Phase } from "../talk/use-spoken-turns";
import { Call, CallButton, type Caller } from "./call";

/** People think longer in the middle of an interview answer than in a chat. */
const SILENCE_MS = 4000;

/** The interview itself. The interviewer speaks, and the microphone follows. */
export function InterviewRoom({
  id,
  title,
  interviewer,
  plan,
  stories,
  saved,
}: {
  id: string;
  title: string;
  interviewer: Caller;
  plan: Planned[];
  /** Names of the learner's own stories, for a hint. */
  stories: string[];
  saved: TalkTurn[];
}) {
  const talk = useSpokenTurns({ id, saved, silenceMs: SILENCE_MS });
  const { turns, line, phase, help, over, auto, error, sendAgain } = talk;
  const { name } = interviewer;
  const [ending, startEnding] = useTransition();
  const [captions, setCaptions] = usePreference("captions");
  const hidden = captions === "off" && !over;
  const at = line.question ?? 0;
  const { type } = plan[at];
  const hasAnswered = turns.some((t) => t.speaker === "learner");

  function end() {
    if (!over && hasAnswered && !window.confirm("End the interview now and see your report?")) return;
    talk.halt();
    startEnding(async () => {
      await endTalk(id);
    });
  }

  const status: Record<Phase, string> = {
    partner: `${name} is speaking`,
    listening: "Your turn. I’m listening.",
    sending: `${name} is thinking about your answer`,
    ready: over ? "Your interview is finished" : "Press Answer when you are ready",
  };
  const tip: Record<Phase, string> = {
    partner: auto ? "Listen first. Your microphone opens by itself." : "Listen first, then press Answer.",
    listening: "The white part is 60 to 90 seconds. Most good answers end there.",
    sending: "One moment.",
    ready: over ? "Your report shows what to change first." : "Take a breath. You can think for a moment before you speak.",
  };

  return (
    <div className="flex min-h-svh flex-col bg-interview">
      <header className="flex items-center justify-between gap-4 px-[clamp(1rem,2.5vw,2.25rem)] py-3.5">
        <Logo href="/today" boxed />
        <ol aria-label="Questions" className="hidden gap-2 md:flex">
          {plan.map((question, i) => {
            const done = i < at || over;
            const now = i === at && !over;
            return (
              <li key={i} aria-current={now ? "step" : undefined} className={`chip min-h-10 ${done ? "bg-ink text-white" : now ? "bg-white" : "bg-[#8dabfa]"}`}>
                {done ? <><Icon name="check" size={16} /><span className="sr-only">Question {i + 1}, done</span></> : i + 1}
                <span className={now || plan.length < 6 ? "max-xl:sr-only" : "sr-only"}>{TYPE_NAMES[question.type]}</span>
              </li>
            );
          })}
        </ol>
        <p className="text-right font-extrabold leading-tight" data-testid="progress"><span className="whitespace-nowrap">Question {at + 1} of {plan.length},</span> {TYPE_NAMES[type]}</p>
      </header>

      <main aria-label={`Interview with ${name}`} className="grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-4 px-[clamp(1rem,2.5vw,2.25rem)] pb-7 pt-1 lg:grid-cols-[minmax(0,1.54fr)_minmax(0,1fr)] lg:gap-6">
        <h1 className="sr-only">{title} with {name}</h1>
        <div>
          <Call talkId={id} interviewer={interviewer} phase={phase} voice={talk.voice}>
            {over ? (
              <CallButton look="main" icon="arrow" onClick={end} disabled={ending}>{ending ? "Opening your report" : "See my report"}</CallButton>
            ) : (
              <>
                {phase === "listening" ? (
                  <CallButton look="main" icon="check" onClick={talk.finish}>I&rsquo;m done</CallButton>
                ) : sendAgain ? (
                  <>
                    <CallButton look="main" onClick={sendAgain}>Send it again</CallButton>
                    <CallButton look="plain" icon="mic" onClick={talk.speak}>Say it again</CallButton>
                  </>
                ) : (
                  <CallButton look="main" icon="mic" onClick={talk.speak} disabled={phase === "sending" || ending}>Answer</CallButton>
                )}
                <CallButton look="plain" icon="captions" pressed={captions === "on"} onClick={() => setCaptions(captions === "on" ? "off" : "on")}>Captions</CallButton>
                {!sendAgain && (
                  <CallButton look="plain" icon="speaker" label="Repeat the question" onClick={talk.hearAgain} disabled={phase === "sending" || phase === "partner" || ending}>Repeat</CallButton>
                )}
                <CallButton look="end" icon="end" label="End interview" onClick={end} disabled={ending || phase === "sending"}>{ending ? "Ending" : "End"}</CallButton>
              </>
            )}
          </Call>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <section aria-label="The question" className="tile bg-white">
            <p className="font-bold text-soft">{name} {over ? "says" : "asks"}</p>
            {hidden ? (
              <p className="mt-1.5 text-lg">
                The question is hidden, as in a real interview. Missed it? Press
                Repeat, or say &ldquo;Sorry, could you repeat that?&rdquo;
              </p>
            ) : (
              <p data-testid="partner-line" className="mt-1.5 text-balance font-display text-[clamp(1.5rem,2.3vw,2.0625rem)] font-extrabold leading-[1.16]">{line.text}</p>
            )}
          </section>

          <section aria-label="Your answer" className={`tile ${phase === "listening" ? "bg-friend" : "bg-interview-mid"}`}>
            <p role="status" className="text-[1.1875rem] font-extrabold leading-snug">{status[phase]}</p>
            {phase === "listening" && <AnswerClock key={line.id} />}
            <p className={`mt-2 text-[0.9375rem] leading-snug ${phase === "listening" ? "font-semibold" : ""}`}>{tip[phase]}</p>
            {error && <p role="alert" className="mt-3 rounded-md bg-sun px-4 py-3 font-bold">{error}</p>}
          </section>

          {!over && (
            help ? (
              <section aria-labelledby="help" className="tile bg-[#dce5ff]" data-testid="help">
                <div className="flex items-center justify-between gap-3">
                  <h2 id="help" className="font-display text-[1.3125rem] font-bold leading-tight">A full answer covers</h2>
                  <button type="button" aria-label="Hide the help" className="-my-2 -mr-2 grid size-11 place-items-center" onClick={talk.hideHelp}><Icon name="close" size={18} /></button>
                </div>
                <ol className="mt-3 grid gap-2">
                  {ANSWER_FRAMES[type].map((part, i) => (
                    <li key={part} className="flex items-center gap-3 rounded-[0.875rem] bg-white px-4 py-2.5 font-bold leading-snug">
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-lg bg-ess text-[0.9375rem] text-white">{i + 1}</span>{part}
                    </li>
                  ))}
                </ol>
                {type === "behavioural" && stories.length > 0 && <p className="mt-4"><strong>Your stories:</strong> {stories.join(", ")}.</p>}
              </section>
            ) : (
              phase !== "sending" && <p><button type="button" className="btn-quiet shadow-none" onClick={talk.askForHelp}><Icon name="help" />Help me answer</button></p>
            )
          )}

          <div className="grid gap-3 px-1 pt-1 leading-snug">
            {!over && (
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={auto} onChange={(e) => talk.changeAuto(e.target.checked)} className="mt-px size-5.5 shrink-0 accent-ink" />
                <span>Open the microphone by itself after each question, and close it when I stop for 4 seconds.</span>
              </label>
            )}
            <p className="text-[0.9375rem]">{name} is an AI with a computer-made face. The app never uses your camera.</p>
          </div>

          {hasAnswered && (
            <details className="part rounded-[1.25rem] bg-white px-5">
              <summary className="flex min-h-14 items-center justify-between gap-4 font-bold">What we said so far<Icon name="plus" className="part-sign" /></summary>
              <div className="pb-4"><Lines turns={turns} partner={name} tone="bg-interview-soft" /></div>
            </details>
          )}
        </div>
      </main>
    </div>
  );
}

/** The line below the clock is two minutes long. */
const LINE_S = 120;

/** Counts up from the moment the microphone opens, and shows a good length. */
function AnswerClock() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <div className="mt-2.5 flex items-center gap-4">
        <SoundMeter className="h-14 min-w-0 flex-1 text-ink" />
        <span role="timer" aria-label="Time of this answer" className="font-display text-[1.875rem] font-extrabold tabular-nums leading-none">{clock(seconds)}</span>
      </div>
      <div aria-hidden className="relative mt-3 h-3 overflow-hidden rounded-full bg-friend-mid">
        <span className="absolute inset-y-0 left-1/2 w-1/4 bg-white" />
        <span className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: `${Math.min(100, (seconds / LINE_S) * 100)}%` }} />
      </div>
    </>
  );
}
