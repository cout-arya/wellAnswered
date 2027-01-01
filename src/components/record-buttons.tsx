import type { ReactNode } from "react";
import type { useTimedAnswer } from "./use-timed-answer";
import { clock } from "./clock";
import { Icon } from "./look/icon";
import { SoundMeter } from "./talk/sound-meter";

/** The buttons, the clock and the messages for recording one answer. */
export function RecordButtons({ answer, start, sending, clockless = false, dark = false, children }: {
  answer: ReturnType<typeof useTimedAnswer>;
  start: string;
  /** Shown while the answer is being worked on. */
  sending: string;
  /** The page shows the time itself. */
  clockless?: boolean;
  /** Stands on a dark card. */
  dark?: boolean;
  /** Stands beside the button, while nothing is being recorded. */
  children?: ReactNode;
}) {
  const { phase, seconds, error, sendAgain } = answer;
  const main = dark ? "btn bg-friend text-ink focus-visible:outline-white" : "btn bg-ink";
  const quiet = dark ? "btn-quiet text-ink focus-visible:outline-white" : "btn-quiet";
  return (
    <div>
      <p role="status" className={phase === "ready" ? "sr-only" : "mb-3 text-lg font-bold"}>
        {phase === "recording" ? "Recording. Press I’m done when you finish." : phase === "sending" ? sending : ""}
      </p>
      {phase === "recording" && (
        <div className="mb-4 flex items-center gap-5">
          <SoundMeter bars={26} className={`h-12 min-w-0 max-w-80 flex-1 ${dark ? "text-interview" : "text-ess"}`} />
          {!clockless && <span role="timer" className="font-display text-3xl font-extrabold tabular-nums leading-none">{clock(seconds)}</span>}
        </div>
      )}
      {error && <p role="alert" className="mb-4 max-w-[60ch] rounded-md bg-sun px-4 py-3 font-bold text-ink">{error}</p>}
      <div className="flex flex-wrap gap-3">
        {phase === "recording" ? (
          <button type="button" className={`btn min-h-15 bg-esh px-9 text-xl outline-3 outline-offset-4 outline-interview-mid ${dark ? "focus-visible:outline-white" : "focus-visible:outline-ink"}`} onClick={answer.finish}><Icon name="check" size={24} />I&rsquo;m done</button>
        ) : sendAgain ? (
          <>
            <button type="button" className={main} onClick={sendAgain}>Send it again</button>
            <button type="button" className={quiet} onClick={answer.record}>Say it again</button>
          </>
        ) : (
          phase === "ready" && <button type="button" className={main} onClick={answer.record}><Icon name="mic" />{start}</button>
        )}
        {phase === "ready" && children}
      </div>
    </div>
  );
}
