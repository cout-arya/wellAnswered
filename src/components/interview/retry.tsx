"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { Retry } from "@/lib/interview/store";
import { compareNumbers } from "@/lib/interview/rounds";
import type { SpeechNumbers } from "@/lib/speech/metrics";
import { TURN_MS } from "@/lib/talk/topics";
import { keepAnswer } from "../baseline/answer-store";
import { Icon } from "../look/icon";
import { RecordButtons } from "../record-buttons";
import { check } from "../request";
import { HearMyself } from "../talk/hear-button";
import { useTimedAnswer } from "../use-timed-answer";
import { NumbersTable } from "./numbers-table";

/** Answers one question again, and shows the first and the latest side by side. */
export function RetryAnswer({
  talkId,
  question,
  first,
  tries,
  children,
}: {
  talkId: string;
  question: number;
  first: SpeechNumbers;
  tries: Retry[];
  /** Stands beside the button. */
  children?: ReactNode;
}) {
  const router = useRouter();
  const answer = useTimedAnswer({
    limitMs: TURN_MS,
    send: async (speech) => {
      const response = await check(
        fetch(`/api/talk/${talkId}/retry/${question}`, {
          method: "POST",
          headers: { "content-type": "application/octet-stream" },
          body: speech,
        }),
      );
      await keepAnswer(((await response.json()) as { attemptId: string }).attemptId, speech);
      router.refresh();
    },
  });
  const latest = tries.at(-1);

  return (
    <div className="mt-4.5">
      {latest && (
        <div className="mb-5 rounded-2xl bg-white px-5 py-4.5" data-testid="retry">
          <h4 className="font-display text-xl font-bold">{tries.length === 1 ? "Your new try" : `Your try number ${tries.length}`}</h4>
          <p className="mt-1.5 max-w-[65ch]">&ldquo;{latest.transcript}&rdquo;</p>
          <p className="mt-2.5 empty:hidden"><HearMyself turnId={latest.id} /></p>
          {latest.review.better.length > 0 && (
            <>
              <p className="mt-4 font-bold">Better than your first answer</p>
              <ul className="mt-1.5 grid max-w-[62ch] gap-1.5">
                {latest.review.better.map((text) => <li key={text} className="flex gap-2.5"><Icon name="check" className="mt-0.5 text-ess" />{text}</li>)}
              </ul>
            </>
          )}
          <p className="mb-4 mt-4 max-w-[62ch]"><strong>Next time:</strong> {latest.review.next}</p>
          <NumbersTable columns={["First answer", "Latest try"]} rows={compareNumbers([first, latest])} />
        </div>
      )}
      <RecordButtons
        answer={answer}
        start={latest ? "Try once more" : "Try this answer again"}
        sending="Comparing it with your first answer."
      >
        {children}
      </RecordButtons>
    </div>
  );
}
