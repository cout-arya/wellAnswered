import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { NumbersTable } from "@/components/interview/numbers-table";
import { PractiseButton } from "@/components/interview/practise-button";
import { PageHead } from "@/components/look/band";
import { Icon } from "@/components/look/icon";
import { InterviewNav } from "@/components/shell/section-nav";
import { DayLimit } from "@/components/usage/day-limit";
import { requireUser } from "@/lib/accounts/user";
import { compareNumbers, ROUNDS, roundsResult } from "@/lib/interview/rounds";
import { pastRounds, readRounds, sameAgain } from "@/lib/interview/store";
import { readQuestions } from "@/lib/profile";
import { QUESTION_TYPES, SOURCE_NAMES, TYPE_NAMES } from "@/lib/questions";
import { showDay } from "@/lib/talk/show";
import { stopped } from "@/lib/usage/meter";

export const metadata: Metadata = {
  title: "Three rounds",
  description: "Give the same answer three times, each time in less time.",
};

const STEPS = [
  { say: "Tell everything you want to say", look: "w-full bg-ink text-white" },
  { say: "Keep the important parts", look: "w-[82%] bg-ess text-white" },
  { say: "The point, what you did, the result", look: "w-[66%] bg-white" },
];

export default function Page() {
  return (
    <main>
      <PageHead
        title="One answer, three rounds"
        tone="interview"
        nav={<InterviewNav />}
        aside={
          <ol aria-label="The three rounds" className="grid min-w-0 flex-[1_1_min(100%,24rem)] grid-cols-[minmax(0,1fr)] gap-2.5">
            {ROUNDS.map((round, i) => (
              <li key={round.step} className={`min-w-63 rounded-[1.25rem] px-5.5 py-3.5 leading-snug ${STEPS[i].look}`}>
                <strong className="font-display text-[1.5625rem] font-extrabold">{round.name}</strong>
                <span className="block">{STEPS[i].say}</span>
              </li>
            ))}
          </ol>
        }
      >
        Say the same answer again and again, in less time. The words come faster, with fewer pauses.
      </PageHead>
      <div className="wrap pb-16 pt-10 sm:pt-12">
        <Suspense fallback={<p className="text-lg">Choosing questions for you.</p>}>
          <Rounds />
        </Suspense>
      </div>
    </main>
  );
}

async function Rounds() {
  const user = await requireUser();
  if (!user) return <NeedsAccount />;
  const [questions, past, limit] = await Promise.all([readQuestions(user.id), pastRounds(user.id, 50), stopped(user, "speaking")]);
  const practised = new Set(past.map((set) => set.question));
  // One of each type, beginning with the learner's own.
  const suggested = QUESTION_TYPES.flatMap((type) => questions.find((q) => q.type === type && !practised.has(q.text)) ?? []);
  const newest = past.find((set) => set.done === ROUNDS.length);
  const last = newest && (await readRounds(user.id, newest.id));
  const others = past.filter((set) => set !== newest).slice(0, 8);
  const again = last && sameAgain(last, questions);

  return (
    <>
      {limit && <div className="mb-9"><DayLimit reason={limit} /></div>}
      <div className="flex flex-wrap items-start gap-x-14 gap-y-12">
        <section aria-labelledby="choose" className="min-w-0 flex-[1.35_1_min(100%,29rem)]">
          <h2 id="choose" className="title">Choose a question</h2>
          <ul className="mt-5 grid gap-3">
            {suggested.map((question, i) => (
              <li key={question.id} className={`flex flex-wrap items-center gap-x-5 gap-y-3.5 rounded-[1.375rem] px-5.5 py-5 ${i ? "bg-mist" : "bg-interview-soft"}`}>
                <div className="flex-[1_1_17rem]">
                  <p className="text-[0.9375rem] text-soft">{TYPE_NAMES[question.type]}. {SOURCE_NAMES[question.source]}</p>
                  <h3 className="mt-0.5 font-display text-[1.375rem] font-bold leading-tight">{question.text}</h3>
                </div>
                <PractiseButton question={question.id} label={question.text} look={i ? "quiet" : "dark"} disabled={Boolean(limit)} />
              </li>
            ))}
          </ul>
          <Link href="/questions" className="btn-quiet mt-4.5 min-h-13">See all questions</Link>
        </section>

        {past.length > 0 && (
          <div className="grid min-w-0 flex-[1_1_min(100%,25rem)] grid-cols-[minmax(0,1fr)] gap-8">
            {last && (
              <section aria-labelledby="last">
                <h2 id="last" className="title">Your last three rounds</h2>
                <div className="tile tile-white mt-5">
                  <p className="text-[0.9375rem] leading-snug text-soft">{showDay(last.day)}. &ldquo;{last.question}&rdquo;</p>
                  <p className="mb-4.5 mt-1.5 font-display text-[1.6875rem] font-bold leading-tight">{roundsResult(last.rounds)}</p>
                  <NumbersTable columns={ROUNDS.map((r) => r.name)} rows={compareNumbers(last.rounds).slice(0, 3)} />
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Link href={`/rounds/${last.id}`} className="btn-quiet">Read my answers</Link>
                    {again && <PractiseButton {...again} label={last.question} disabled={Boolean(limit)}>Do it again</PractiseButton>}
                  </div>
                </div>
              </section>
            )}
            {others.length > 0 && (
              <section aria-labelledby="past">
                <h2 id="past" className="font-display text-xl font-bold">Practised before</h2>
                <ul className="mt-2">
                  {others.map((set) => (
                    <li key={set.id} className="border-t border-line">
                      <Link href={`/rounds/${set.id}`} className="press flex items-center justify-between gap-4 bg-white py-3.5 leading-snug">
                        <span>
                          <strong>{set.question}</strong>
                          <span className="block text-[0.9375rem] text-soft">{showDay(set.day)}, {set.done === ROUNDS.length ? "finished" : `${set.done} of ${ROUNDS.length} rounds`}</span>
                        </span>
                        <Icon name="arrow" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}
