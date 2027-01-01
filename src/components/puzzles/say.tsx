"use client";

import { useState } from "react";
import type { SayPuzzle } from "@/lib/puzzles/puzzles";
import { RecordButtons } from "../record-buttons";
import { check } from "../request";
import { useTimedAnswer } from "../use-timed-answer";
import { Said } from "./said";

const LIMIT_MS = 20_000;

/** Says the better sentence aloud. Speech can be heard wrongly, so any number of tries is fine. */
export function Say({
  puzzle,
  onRight,
  onGiveUp,
  onSkip,
}: {
  puzzle: SayPuzzle;
  /** The answer was right, and it is saved. */
  onRight: () => void;
  onGiveUp: () => void;
  /** For a learner who cannot speak where they are. */
  onSkip: () => void;
}) {
  const [heard, setHeard] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const answer = useTimedAnswer({
    limitMs: LIMIT_MS,
    send: async (speech) => {
      const response = await check(
        fetch(`/api/puzzles/${puzzle.id}/say`, {
          method: "POST",
          headers: { "content-type": "application/octet-stream" },
          body: speech,
        }),
      );
      const result = (await response.json()) as { right: boolean; heard: string };
      if (result.right) onRight();
      else setHeard(result.heard);
    },
  });
  return (
    <div>
      <Said puzzle={puzzle} />
      <div className="mt-6 rounded-[1.625rem] bg-white px-5.5 py-6 sm:px-7">
        {shown ? (
          <>
            <p className="font-bold">Say this:</p>
            <p className="mt-1 font-display text-[clamp(1.625rem,3vw,2.25rem)] font-bold leading-snug">{puzzle.answer}</p>
          </>
        ) : (
          <p className="text-[1.1875rem]">Press Speak and say it the better way.</p>
        )}
        {heard && answer.phase === "ready" && !answer.error && (
          <div role="status" className="mt-4 rounded-[1.125rem] bg-friend-soft px-5 py-4">
            <p className="font-bold">I heard: &ldquo;{heard}&rdquo;</p>
            <p className="mt-1">That is not quite it, or I heard you wrongly. Try once more, a little slower.</p>
          </div>
        )}
        <div className="mt-5">
          <RecordButtons answer={answer} start={heard ? "Try again" : "Speak"} sending="Listening to what you said.">
            {!shown && <button type="button" className="btn-quiet min-h-13" onClick={() => setShown(true)}>Show me the sentence</button>}
          </RecordButtons>
        </div>
      </div>
      {answer.phase === "ready" && (
        <p className="mt-5">
          {heard ? (
            <button type="button" className="btn bg-sun-mid text-ink" onClick={onGiveUp}>Go on</button>
          ) : (
            <button type="button" className="btn bg-sun-mid text-ink" onClick={onSkip}>I can&rsquo;t speak now</button>
          )}
        </p>
      )}
    </div>
  );
}
