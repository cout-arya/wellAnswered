"use client";

import { useState } from "react";
import { Icon } from "../look/icon";
import { check } from "../request";
import { HearButton } from "../talk/hear-button";
import { useTimedAnswer } from "../use-timed-answer";

const LIMIT_MS = 20_000;

/** Says one better sentence aloud, right where it is shown. */
export function SayNow({ puzzleId, voice, canSpeak }: {
  /** The spoken puzzle that checks this sentence. */
  puzzleId: string;
  /** Where the sentence can be heard. */
  voice: string;
  canSpeak: boolean;
}) {
  const [result, setResult] = useState<{ right: boolean; heard: string } | null>(null);
  const { phase, error, record, finish } = useTimedAnswer({
    limitMs: LIMIT_MS,
    send: async (body) => {
      const response = await check(
        fetch(`/api/puzzles/${puzzleId}/say`, { method: "POST", headers: { "content-type": "application/octet-stream" }, body }),
      );
      setResult((await response.json()) as { right: boolean; heard: string });
    },
  });
  const say = () => {
    setResult(null);
    record();
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        {canSpeak && (
          phase === "recording" ? (
            <button type="button" className="btn min-h-11 rounded-[0.75rem] bg-esh px-4.5" onClick={finish}><Icon name="stop" size={18} />I&rsquo;m done</button>
          ) : (
            <button type="button" className="btn min-h-11 rounded-[0.75rem] bg-ink px-4.5" onClick={say} disabled={phase === "sending"}>
              <Icon name="mic" size={18} />
              {phase === "sending" ? "Checking" : result || error ? "Say it again" : "Say it now"}
            </button>
          )
        )}
        {phase === "ready" && <HearButton src={voice} />}
      </div>
      <div role="status" className="empty:hidden">
        {phase === "recording" && <p className="mt-3 font-bold">Recording. Say the sentence, then press I&rsquo;m done.</p>}
        {phase === "ready" && !error && result && (
          <p className="mt-3">
            {result.right ? (
              <strong>Yes, that is right. Well said!</strong>
            ) : (
              <>I heard: &ldquo;{result.heard}&rdquo; That is not quite it, or I heard you wrongly. Try once more, a little slower.</>
            )}
          </p>
        )}
      </div>
      {error && <p role="alert" className="mt-3 font-bold">{error}</p>}
    </div>
  );
}
