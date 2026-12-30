"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { endTalk } from "@/app/talk-actions";
import type { Planned } from "@/lib/interview/plan";
import { ANSWER_FRAMES, TYPE_NAMES } from "@/lib/questions";
import type { TalkTurn } from "@/lib/talk/topics";
import { clock } from "../clock";
import { Band } from "../look/band";
import { Lines } from "../talk/lines";
import { useSpokenTurns, type Phase } from "../talk/use-spoken-turns";
import { Call, CallButton, type Caller } from "./call";
import { useCamera } from "./use-camera";

/** People think longer in the middle of an interview answer than in a chat. */
const SILENCE_MS = 4000;

const TEXT_KEY = "interview-hide-questions";
const textChanged = "interview-text-changed";
const hidesText = () => {
  try {
    return localStorage.getItem(TEXT_KEY) === "yes";
  } catch {
    return false;
  }
};
function onTextChange(update: () => void) {
  window.addEventListener(textChanged, update);
  return () => window.removeEventListener(textChanged, update);
}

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
  const camera = useCamera();
  const { name } = interviewer;
  const [ending, startEnding] = useTransition();
  const hidden = useSyncExternalStore(onTextChange, hidesText, () => false);
  const at = line.question ?? 0;
  const { type } = plan[at];
  const hasAnswered = turns.some((t) => t.speaker === "learner");

  function hideText(hide: boolean) {
    try {
      localStorage.setItem(TEXT_KEY, hide ? "yes" : "no");
    } catch {
      // Private windows may refuse. The text then stays visible.
    }
    window.dispatchEvent(new Event(textChanged));
  }

  function end() {
    if (!over && hasAnswered && !window.confirm("End the interview now and see your report?")) return;
    talk.halt();
    camera.turnOff();
    startEnding(async () => {
      await endTalk(id);
    });
  }

  const status: Record<Phase, string> = {
    partner: `${name} is speaking`,
    listening: "Your turn. I'm listening.",
    sending: `${name} is thinking about your answer`,
    ready: over ? "Your interview is finished" : "Press Answer when you are ready",
  };

  return (
    <section aria-label={`Interview with ${name}`}>
      <Band tone="interview" className="pb-8 pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
          <h1 className="font-display text-2xl font-extrabold">{title}</h1>
          <p className="font-semibold" data-testid="progress">Question {at + 1} of {plan.length}, {TYPE_NAMES[type]}</p>
        </div>
        <div aria-hidden className="mt-3 flex gap-1.5">
          {plan.map((_, i) => <div key={i} className={`h-1.5 grow rounded-full ${i < at || over ? "bg-ink" : i === at ? "bg-white" : "bg-ink/20"}`} />)}
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:gap-7">
          <Call talkId={id} interviewer={interviewer} phase={phase} voice={talk.voice} camera={camera}>
            {over ? (
              <CallButton look="main" onClick={end} disabled={ending}>{ending ? "Opening your report" : "See my report"}</CallButton>
            ) : (
              <>
                {phase === "listening" ? (
                  <CallButton look="main" icon="microphone" onClick={talk.finish}>I&rsquo;m done</CallButton>
                ) : sendAgain ? (
                  <>
                    <CallButton look="main" onClick={sendAgain}>Send it again</CallButton>
                    <CallButton look="plain" icon="microphone" onClick={talk.speak}>Say it again</CallButton>
                  </>
                ) : (
                  <CallButton look="main" icon="microphone" onClick={talk.speak} disabled={phase === "sending" || ending}>Answer</CallButton>
                )}
                <CallButton look="plain" icon="camera" onClick={camera.stream ? camera.turnOff : camera.turnOn} disabled={camera.starting || ending}>
                  {camera.stream ? "Camera off" : "Camera on"}
                </CallButton>
                <CallButton look="end" icon="end" onClick={end} disabled={ending || phase === "sending"}>
                  {ending ? "Opening your report" : "End interview"}
                </CallButton>
              </>
            )}
          </Call>

          <div className="flex min-w-0 flex-col gap-4">
            <p role="status" className="text-lg font-bold">{status[phase]}</p>
            <div className="rounded-lg bg-white px-5 py-4 sm:px-7 sm:py-6">
              {hidden && !over ? (
                <p className="max-w-[50ch] text-lg text-soft">
                  The question is hidden, as in a real interview. Missed it? Say
                  &ldquo;Sorry, could you repeat that?&rdquo;
                </p>
              ) : (
                <p data-testid="partner-line" className="font-display text-[clamp(1.375rem,2.4vw,1.75rem)] font-bold leading-[1.25]">
                  {line.text}
                </p>
              )}
            </div>
            {error && <p role="alert" className="text-lg font-bold">{error}</p>}
            {camera.problem && <p role="alert">{camera.problem}</p>}
            {phase === "listening" && <AnswerClock key={line.id} />}
            {help && !over && (
              <div className="rounded-lg bg-interview-soft px-5 py-4 text-lg sm:px-7" data-testid="help">
                <p className="font-bold">A simple order to follow:</p>
                <ol className="mt-1 list-decimal pl-6">
                  {ANSWER_FRAMES[type].map((part) => <li key={part}>{part}</li>)}
                </ol>
                {type === "behavioural" && stories.length > 0 && (
                  <p className="mt-3"><strong>Your stories:</strong> {stories.join(", ")}.</p>
                )}
              </div>
            )}
            {!over && phase !== "sending" && (!help || phase === "ready") && (
              <div className="flex flex-wrap items-center gap-3">
                {!help && <button type="button" className="btn-quiet" onClick={talk.askForHelp}>Help me answer</button>}
                {phase === "ready" && <button type="button" className="btn-quiet" onClick={talk.hearAgain} disabled={ending}>Hear it again</button>}
              </div>
            )}
          </div>
        </div>
      </Band>

      <Band className="py-8">
        <div className="grid max-w-[60ch] gap-3">
          <Option checked={auto} onChange={talk.changeAuto}>
            Open the microphone by itself after each question, and close it when I
            stop for 4 seconds.
          </Option>
          <Option checked={hidden} onChange={hideText}>
            Hide the questions, so I practise listening.
          </Option>
        </div>
        <p className="mt-5 max-w-[60ch] text-soft">
          {name} is an AI with a computer-made face. Your camera is only for you:
          the picture stays in your browser and is never recorded, sent or judged.
        </p>

        {hasAnswered && (
          <details className="mt-10 max-w-[65ch] border-t border-line pt-5">
            <summary className="cursor-pointer text-lg font-bold">What we said so far</summary>
            <Lines turns={turns} partner={name} />
          </details>
        )}
      </Band>
    </section>
  );
}

function Option({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5 shrink-0 accent-ink" />
      <span>{children}</span>
    </label>
  );
}

/** Counts up from the moment the microphone opens. */
function AnswerClock() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="text-lg">
      <span role="timer" className="font-bold tabular-nums">{clock(seconds)}</span>{" "}
      Most good answers take 60 to 90 seconds.
    </p>
  );
}
