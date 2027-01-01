import type { Metadata } from "next";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { PageHead } from "@/components/look/band";
import { AddQuestion, NewJob, QuestionBank } from "@/components/questions/question-bank";
import { InterviewNav } from "@/components/shell/section-nav";
import { DayLimit } from "@/components/usage/day-limit";
import { requireUser } from "@/lib/accounts/user";
import { pastRounds } from "@/lib/interview/store";
import { readQuestions } from "@/lib/profile";
import { stopped } from "@/lib/usage/meter";

export const metadata: Metadata = { title: "Questions" };

export default function Page({ searchParams }: PageProps<"/questions">) {
  return (
    <main>
      <PageHead title="Your question bank" tone="interview" nav={<InterviewNav />}>
        Choose a question, and practise it in three timed rounds.
      </PageHead>
      <div className="wrap pb-16 pt-9 sm:pt-10">
        <Suspense fallback={<p className="text-lg">Opening your questions.</p>}>
          <Bank searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Bank({ searchParams }: Pick<PageProps<"/questions">, "searchParams">) {
  const user = await requireUser();
  if (!user) return <NeedsAccount />;
  const isNew = (await searchParams).new === "1";
  const [questions, past, limit] = await Promise.all([readQuestions(user.id), pastRounds(user.id, 200), stopped(user, "speaking")]);
  const written = questions.filter((q) => q.source === "resume" || q.source === "job").length;
  return (
    <>
      {limit && <div className="mb-8"><DayLimit reason={limit} /></div>}
      {written > 0 && (
        <p role={isNew ? "status" : undefined} className={`mb-7 max-w-[65ch] text-lg ${isNew ? "rounded-2xl bg-sun px-4.5 py-3.5" : ""}`}>
          {isNew && <strong>Your new questions are ready. </strong>}
          {written === 1 ? "1 question comes" : `${written} questions come`} from your resume and the job you want.
        </p>
      )}
      <div className="flex flex-wrap items-start gap-x-14 gap-y-11">
        <QuestionBank questions={questions} practised={[...new Set(past.map((set) => set.question))]} disabled={Boolean(limit)} />
        <aside className="grid min-w-0 flex-[1_1_min(100%,20rem)] gap-5">
          <AddQuestion />
          <NewJob personal={written > 0} />
        </aside>
      </div>
    </>
  );
}
