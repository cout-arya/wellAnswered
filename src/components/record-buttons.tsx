import type { ReactNode } from "react";
import type { useTimedAnswer } from "./use-timed-answer";
import { clock } from "./clock";
import { Icon } from "./look/icon";

/** The buttons, the timer and the messages for recording one answer. */
export function RecordButtons({
  answer,
  start,
  sending,
  countdown = false,
  children,
}: {
  answer: ReturnType<typeof useTimedAnswer>;
  start: string;
  /** Shown while the answer is being worked on. */
  sending: string;
  /** Counts down to the end instead of up. */
  countdown?: boolean;
  /** Stands beside the button, while nothing is being recorded. */
  children?: ReactNode;
}) {
  const { phase, seconds, secondsLeft, error, sendAgain } = answer;
  return (
    <div>
      {phase === "recording" && (
        <p className="mb-4 text-lg">
          <span role="timer" className="font-display text-4xl font-bold tabular-nums">{clock(countdown ? secondsLeft : seconds)}</span>
          {countdown && <span className="ml-3 text-soft">left</span>}
        </p>
      )}
      <p role="status" className={phase === "ready" ? "sr-only" : "mb-4 text-lg font-bold"}>
        {phase === "recording" ? "Recording. Press I’m done when you finish." : phase === "sending" ? sending : ""}
      </p>
      {error && <p role="alert" className="mb-4 max-w-[60ch] text-lg font-bold">{error}</p>}
      <div className="flex flex-wrap gap-3">
        {phase === "recording" ? (
          <button type="button" className="btn bg-esh" onClick={answer.finish}><Icon name="stop" />I&rsquo;m done</button>
        ) : sendAgain ? (
          <>
            <button type="button" className="btn bg-ink" onClick={sendAgain}>Send it again</button>
            <button type="button" className="btn-quiet" onClick={answer.record}>Say it again</button>
          </>
        ) : (
          phase === "ready" && <button type="button" className="btn bg-ink" onClick={answer.record}><Icon name="mic" />{start}</button>
        )}
        {phase === "ready" && children}
      </div>
    </div>
  );
}
