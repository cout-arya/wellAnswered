"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { beginBaseline } from "@/app/profile-actions";
import { ANSWER_S, BASELINE_STEPS, STEP_MS, THINKING_S, type BaselineStep } from "@/lib/baseline";
import { toDay } from "@/lib/review";
import { SubmitButton } from "../account/submit-button";
import { clock } from "../clock";
import { Keywords } from "../keywords";
import { Icon } from "../look/icon";
import { closeMicrophone, openMicrophone, recordSpeech, RecorderError } from "../recorder";
import { check } from "../request";
import { Ring } from "../ring";
import { SoundMeter } from "../talk/sound-meter";
import { keepAnswer } from "./answer-store";

type Phase = "ready" | "thinking" | "recording" | "sending";

const TITLES: Record<BaselineStep["kind"], string> = {
  passage: "Read this aloud at a comfortable speed.",
  answer: "Answer this question in your own words.",
};
/** Short names of the steps, in their order. */
const NAMES = ["Your day", "Read aloud", "About you", "Your project"];
const MAIN = "btn min-h-15 px-8 text-[1.1875rem]";

export function BaselineTest({ done: saved }: { done: string[] }) {
  const router = useRouter();
  const [done, setDone] = useState(saved);
  const [phase, setPhase] = useState<Phase>("ready");
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stop = useRef<AbortController | null>(null);

  const index = BASELINE_STEPS.findIndex((step) => !done.includes(step.id));
  const step = BASELINE_STEPS[index] as BaselineStep | undefined;

  useEffect(() => closeMicrophone, []);

  // Counts up while thinking or recording.
  useEffect(() => {
    if (phase !== "thinking" && phase !== "recording") return;
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(timer);
  }, [phase]);

  if (!step) return <p className="wrap py-14 font-display text-2xl font-bold" role="status">Adding up your results.</p>;
  const { id, kind } = step;

  async function send(speech: Blob) {
    setPhase("sending");
    setError(null);
    try {
      const response = await check(
        fetch(`/api/baseline/${id}?day=${toDay(new Date())}`, {
          method: "POST",
          headers: { "content-type": "application/octet-stream" },
          body: speech,
        }),
      );
      const result = (await response.json()) as { done: string[]; finished: boolean; attemptId: string | null };
      // Kept in this browser only, to play beside later answers.
      if (kind === "answer" && result.attemptId) await keepAnswer(result.attemptId, speech);
      setRecording(null);
      setDone(result.done);
      setPhase("ready");
      if (BASELINE_STEPS.every((s) => result.done.includes(s.id))) {
        closeMicrophone();
        router.refresh();
      }
    } catch (problem) {
      setPhase("ready");
      setError((problem as Error).message);
    }
  }

  async function record() {
    setError(null);
    setRecording(null);
    let speech: Blob;
    try {
      await openMicrophone();
      setSeconds(0);
      setPhase("recording");
      stop.current = new AbortController();
      speech = (await recordSpeech(STEP_MS[kind], stop.current.signal)).file;
    } catch (problem) {
      setPhase("ready");
      setError(problem instanceof RecorderError ? problem.message : "Recording failed. Reload the page and try again.");
      return;
    }
    setRecording(speech);
    await send(speech);
  }

  const thinkingLeft = Math.max(0, THINKING_S - seconds);
  const showsQuestion = kind !== "answer" || phase !== "ready" || recording || error;
  const limit = STEP_MS[kind] / 1000;

  return (
    <section aria-label="Starting test">
      <div className="bg-interview-soft">
        <div className="wrap pb-10 pt-8">
          <p className="font-bold">Step {index + 1} of {BASELINE_STEPS.length}</p>
          <ol aria-label="Steps" className="mt-2.5 flex flex-wrap gap-2">
            {NAMES.map((name, i) => (
              <li
                key={name}
                aria-current={i === index ? "step" : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-[0.875rem] px-4 font-bold ${i === index ? "bg-ink text-white" : i < index ? "bg-white" : "bg-interview-mid"}`}
              >
                {i < index && <><Icon name="check" size={18} /><span className="sr-only">Done:</span></>}{name}
              </li>
            ))}
          </ol>
          <div key={id} className="mt-7 flex flex-wrap items-center gap-x-14 gap-y-8">
            <div className="min-w-0 flex-[1.8_1_min(100%,28rem)]">
              <p className="text-[1.1875rem]">{TITLES[kind]}</p>
              {step.kind === "passage" ? (
                <p data-testid="passage" className="mt-3 rounded-[1.625rem] bg-white px-5.5 py-6 text-[clamp(1.25rem,2.1vw,1.5rem)] leading-[1.6] sm:px-7.5 sm:py-7">{step.text}</p>
              ) : showsQuestion ? (
                <h1 data-testid="question" className="mt-2.5 max-w-[19ch] font-display text-[clamp(2.125rem,4.7vw,3.75rem)] font-extrabold leading-[1.06] tracking-[-0.01em]">{step.question}</h1>
              ) : (
                <>
                  <h1 className="mt-2.5 max-w-[16ch] font-display text-[clamp(2.125rem,4.7vw,3.75rem)] font-extrabold leading-[1.06] tracking-[-0.01em]">Ready for a question?</h1>
                  <p className="mt-4 max-w-[46ch] text-[1.1875rem]">You get {THINKING_S} seconds to note three keywords. Then speak for {ANSWER_S.min} to {ANSWER_S.max} seconds.</p>
                </>
              )}
            </div>
            <div className="grid flex-[1_1_15rem] place-items-center">
              {phase === "recording" ? (
                <Ring share={1 - seconds / limit} value={clock(seconds)} word="of speaking" timer />
              ) : phase === "thinking" && thinkingLeft > 0 ? (
                <Ring share={thinkingLeft / THINKING_S} value={String(thinkingLeft)} word="seconds to think" timer />
              ) : (
                <Ring share={1} value={clock(limit)} word="at most" />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="wrap flex flex-wrap items-end gap-x-14 gap-y-7 pb-14 pt-8">
        {step.kind === "answer" && showsQuestion && (
          <div className="min-w-0 flex-[1.8_1_min(100%,28rem)]"><Keywords disabled={phase === "sending"} /></div>
        )}
        <div className="min-w-0 flex-[1_1_15rem]">
          <div aria-live="polite" className="font-bold empty:hidden">
            {phase === "thinking" && thinkingLeft === 0 && <p className="mb-4">Time to speak. Press Start answering.</p>}
            {phase === "sending" && <p className="mb-4">Writing down what you said. This takes a few seconds.</p>}
          </div>
          {phase === "recording" && (
            <>
              <p className="mb-3 font-bold" role="status">
                Recording. {kind === "answer" && `Aim for ${ANSWER_S.min} to ${ANSWER_S.max} seconds. `}Press Stop when you finish.
              </p>
              <SoundMeter bars={26} className="mb-4 h-12 max-w-80 text-ess" />
            </>
          )}
          {error && <p role="alert" className="mb-4 max-w-[60ch] rounded-md bg-sun px-4 py-3 font-bold">{error}</p>}
          <div className="flex flex-wrap items-center gap-3">
            {phase === "recording" ? (
              <button type="button" className={`${MAIN} bg-esh`} onClick={() => stop.current?.abort()}><Icon name="stop" />Stop</button>
            ) : recording && error ? (
              <>
                <button type="button" className={`${MAIN} bg-ink`} onClick={() => send(recording)}>Send it again</button>
                <button type="button" className="btn-quiet" onClick={record}>Record again</button>
              </>
            ) : !showsQuestion ? (
              <button type="button" className={`${MAIN} bg-ink`} onClick={() => { setSeconds(0); setPhase("thinking"); }}>Show the question</button>
            ) : (
              <button type="button" className={`${MAIN} bg-ink`} onClick={record} disabled={phase === "sending"}>
                <Icon name="mic" />{phase === "sending" ? "Sending" : kind === "answer" ? "Start answering" : "Record"}
              </button>
            )}
          </div>
        </div>
      </div>

      {done.length > 0 && phase === "ready" && (
        <form
          action={beginBaseline}
          className="wrap pb-12"
          onSubmit={(event) => {
            if (!window.confirm("Delete the steps you have done in this test and start again?")) event.preventDefault();
          }}
        >
          <SubmitButton className="min-h-11 font-bold underline underline-offset-4" waiting="Starting again">Start the test again</SubmitButton>
        </form>
      )}
    </section>
  );
}
