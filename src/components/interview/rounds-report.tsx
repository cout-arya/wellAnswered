import Link from "next/link";
import { COVERED_NAMES } from "@/lib/interview/plan";
import { compareNumbers, ROUNDS, roundsResult } from "@/lib/interview/rounds";
import type { RoundSet } from "@/lib/interview/store";
import { perMinute } from "@/lib/speech/metrics";
import { showDay } from "@/lib/talk/show";
import { voiceUrl } from "@/lib/talk/voice";
import { Band } from "../look/band";
import { HearMyself } from "../talk/hear-button";
import { NumbersTable } from "./numbers-table";
import { PractiseButton } from "./practise-button";
import { ReviewMaker } from "./review-maker";
import { Stronger } from "./stronger";

/** `again` starts the same question or story once more, when it still exists. */
export function RoundsReport({ set, again }: { set: RoundSet; again?: { question?: string; story?: string } }) {
  const speeds = set.rounds.map((r) => Math.round(perMinute(r.words, r.speechMs)));
  const top = Math.max(1, ...speeds);
  return (
    <article>
      <Band tone="interview" className="flex flex-wrap items-center gap-x-14 gap-y-7 py-9 sm:py-11">
        <div className="min-w-0 flex-[1.4_1_min(100%,26rem)]">
          <p className="max-w-[60ch] text-lg font-semibold">Three rounds, {showDay(set.day)}. &ldquo;{set.question}&rdquo;</p>
          <h1 className="mt-2 max-w-[20ch] font-display text-[clamp(2.125rem,4.4vw,3.5rem)] font-extrabold leading-[1.06] tracking-[-0.01em]">{roundsResult(set.rounds)}</h1>
        </div>
        <div className="tile flex-[1_1_20rem] bg-white">
          <h2 className="font-display text-xl font-bold">Words a minute</h2>
          <ol className="mt-4 grid gap-3">
            {speeds.map((speed, i) => (
              <li key={i} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 leading-tight">
                {ROUNDS[i].name}
                <span className="flex items-center gap-2.5">
                  <span aria-hidden className="h-6 rounded-r-[0.3125rem] bg-ess" style={{ width: `${(speed / top) * 78}%` }} />
                  <strong>{speed}</strong>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </Band>

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 pb-16 pt-10 sm:pt-12">
        <div className="flex flex-wrap items-start gap-7">
          <div className="min-w-0 flex-[1.3_1_min(100%,27rem)]">
            {set.review ? (
              <section aria-labelledby="feedback" className="tile bg-interview-soft">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id="feedback" className="font-display text-[1.6875rem] font-extrabold leading-tight">Your answer</h2>
                  <span className="chip bg-white">{COVERED_NAMES[set.review.covered]}</span>
                </div>
                <p className="mt-2.5 max-w-[62ch] text-lg">{set.review.note}</p>
                <Stronger title="h3" text={set.review.stronger} src={voiceUrl("rounds", set.id)} />
              </section>
            ) : (
              <ReviewMaker id={set.id} />
            )}
          </div>
          <section aria-labelledby="numbers" className="tile tile-white min-w-0 flex-[1_1_min(100%,24rem)]">
            <h2 id="numbers" className="mb-4 font-display text-[1.6875rem] font-extrabold leading-tight">Round by round</h2>
            <NumbersTable columns={ROUNDS.map((r) => r.name)} rows={compareNumbers(set.rounds)} />
          </section>
        </div>

        <section aria-labelledby="said">
          <h2 id="said" className="title">What you said</h2>
          <ol className="mt-5 grid gap-4 lg:grid-cols-3">
            {set.rounds.map((round, i) => (
              <li key={round.id} className="tile flex flex-col bg-mist">
                <h3 className="font-display text-xl font-bold">Round {round.step}, {ROUNDS[i].name}</h3>
                <p className="mb-4 mt-2 max-w-[65ch]">&ldquo;{round.transcript}&rdquo;</p>
                <p className="mt-auto empty:hidden"><HearMyself turnId={round.id} /></p>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/rounds" className="btn bg-ink">Practise another question</Link>
          {again && <PractiseButton {...again} label={set.question}>Do it again</PractiseButton>}
          <Link href="/interview" className="btn-quiet">Start an interview</Link>
        </div>
      </div>
    </article>
  );
}
