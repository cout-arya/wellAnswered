"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ROUNDS } from "@/lib/interview/rounds";
import type { RoundSet } from "@/lib/interview/store";
import { AnswerOrder } from "../answer-order";
import { keepAnswer } from "../baseline/answer-store";
import { clock } from "../clock";
import { Keywords } from "../keywords";
import { Icon } from "../look/icon";
import { Logo } from "../look/logo";
import { RecordButtons } from "../record-buttons";
import { check } from "../request";
import { Ring } from "../ring";
import { useTimedAnswer } from "../use-timed-answer";

const THINKING_S = 30;
const SAY = [
  "Plan your answer and note three keywords. Then say everything you want to say.",
  "Well done. Now say the same thing again, a little faster. Keep the important parts.",
  "Last one. Give the main point, what you did and the result.",
];

/** The three rounds, one after another, on a screen with nothing else. */
export function Rounds({ set }: { set: RoundSet }) {
  const router = useRouter();
  const [done, setDone] = useState(set.rounds.length);
  const round = ROUNDS[Math.min(done, ROUNDS.length - 1)];
  const answer = useTimedAnswer({
    limitMs: round.limitMs,
    send: async (speech) => {
      const response = await check(
        fetch(`/api/rounds/${set.id}/${round.step}`, {
          method: "POST",
          headers: { "content-type": "application/octet-stream" },
          body: speech,
        }),
      );
      await keepAnswer(((await response.json()) as { attemptId: string }).attemptId, speech);
      setDone(done + 1);
      if (done + 1 === ROUNDS.length) router.refresh();
    },
  });
  const { phase, secondsLeft } = answer;

  if (done >= ROUNDS.length) {
    return <main className="grid min-h-svh place-items-center bg-interview px-5"><p role="status" className="font-display text-2xl font-bold">Adding up your three rounds</p></main>;
  }
  return (
    <div className="flex min-h-svh flex-col bg-interview">
      <header className="flex items-center justify-between gap-4 px-[clamp(1rem,2.2vw,2rem)] py-3.5">
        <Logo href="/today" boxed />
        <Link href="/rounds" className="btn-quiet shrink-0 bg-interview-mid shadow-none">Stop here</Link>
      </header>

      <main className="flex flex-1 flex-col">
        <section aria-label="The question" className="wrap flex flex-1 flex-wrap items-center gap-x-14 gap-y-7 pb-9 pt-5">
          <div className="min-w-0 flex-[1.5_1_min(100%,28rem)]">
            <ol aria-label="Rounds" className="mb-6 flex flex-wrap gap-2">
              {ROUNDS.map((r, i) => (
                <li
                  key={r.step}
                  aria-current={i === done ? "step" : undefined}
                  className={`flex min-h-11.5 items-center gap-2 rounded-[0.875rem] px-4 font-bold ${i === done ? "bg-ink text-white" : i < done ? "bg-white" : "bg-[#9db6fa]"}`}
                >
                  {i < done ? <><Icon name="check" size={18} /><span className="sr-only">Done:</span></> : <span className="font-display font-extrabold"><span className="sr-only">Round </span>{r.step}</span>}
                  {r.name}
                </li>
              ))}
            </ol>
            <h1 className="max-w-[17ch] font-display text-[clamp(2.125rem,4.7vw,3.875rem)] font-extrabold leading-[1.04] tracking-[-0.01em]">{set.question}</h1>
            <p className="mt-4 max-w-[44ch] text-[1.1875rem]">{SAY[done]}</p>
          </div>
          <div className="grid flex-[1_1_17rem] place-items-center">
            {phase === "recording" ? (
              <Ring share={(secondsLeft * 1000) / round.limitMs} value={clock(secondsLeft)} word="left" timer />
            ) : done === 0 && phase === "ready" ? (
              <Thinking then={clock(round.limitMs / 1000)} />
            ) : (
              <Ring share={1} value={clock(round.limitMs / 1000)} word="to speak" />
            )}
          </div>
        </section>

        <section aria-label="Your answer" className="rounded-t-[1.625rem] bg-white sm:rounded-t-[2.125rem]">
          <div className="wrap flex flex-wrap items-start gap-x-12 gap-y-7 pb-8 pt-7">
            <div className="order-2 grid min-w-0 flex-[1.5_1_min(100%,27rem)] gap-5.5 lg:order-1">
              <AnswerOrder type={set.type} />
              <Keywords disabled={phase === "sending"} />
              {set.story && phase !== "recording" && (
                <details className="part rounded-[1.25rem] bg-mist px-5" open={done === 0}>
                  <summary className="flex min-h-14 items-center justify-between gap-4 font-bold">Your story: {set.story.title}<Icon name="plus" className="part-sign" /></summary>
                  <div className="grid max-w-[65ch] gap-2 pb-5">
                    <p>{set.story.situation}</p>
                    <p>{set.story.action}</p>
                    <p>{set.story.result}</p>
                  </div>
                </details>
              )}
            </div>
            <div className="order-1 min-w-0 flex-[1_1_17rem] lg:order-2">
              {phase === "ready" && (
                <div className="mb-4">
                  <h2 className="font-display text-[1.6875rem] font-bold leading-tight">Round {round.step} of {ROUNDS.length}</h2>
                  <p>You have {round.name}. You can stop earlier.</p>
                </div>
              )}
              <RecordButtons answer={answer} start={`Start round ${round.step}`} sending="Writing down what you said." clockless />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

/** A short time to plan. The learner can begin sooner or later. */
function Thinking({ then }: { then: string }) {
  const [left, setLeft] = useState(THINKING_S);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setLeft(Math.max(0, THINKING_S - Math.floor((Date.now() - started) / 1000))), 250);
    return () => clearInterval(timer);
  }, []);
  return left > 0 ? <Ring share={left / THINKING_S} value={String(left)} word="seconds to think" /> : <Ring share={1} value={then} word="to speak" />;
}
