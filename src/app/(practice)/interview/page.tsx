import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { InterviewSetup } from "@/components/interview/setup";
import { Band } from "@/components/look/band";
import { MicCheck } from "@/components/profile/mic-check";
import { MissingKeys } from "@/components/missing-keys";
import { InterviewNav } from "@/components/shell/section-nav";
import { DayLimit } from "@/components/usage/day-limit";
import { TalkList } from "@/components/talk/talk-list";
import { learnerToday } from "@/lib/today";
import { requireUser } from "@/lib/accounts/user";
import { missingServices } from "@/lib/connected";
import { readProfile, readQuestions } from "@/lib/profile";
import { pastTalks } from "@/lib/talk/store";
import { minutesLeft, stopped } from "@/lib/usage/meter";

export const metadata: Metadata = {
  title: "Interviews",
  description: "Practise a spoken job interview with an AI interviewer.",
};

export default function Page() {
  return (
    <main>
      <Band tone="interview" className="pb-30 pt-9 sm:pt-10">
        <h1 className="font-display text-[clamp(2.375rem,5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">Who is across the table today?</h1>
        <p className="mt-3 max-w-[56ch] text-[1.1875rem] leading-normal">
          They ask aloud, listen, and follow up on what you say. Afterwards you
          get a report, and you can try any answer again.
        </p>
        <InterviewNav />
      </Band>
      <div className="wrap -mt-21 pb-16">
        <Suspense fallback={<p className="tile tile-white text-lg">Calling your interviewer.</p>}>
          <Interviews />
        </Suspense>
      </div>
    </main>
  );
}

async function Interviews() {
  const user = await requireUser();
  if (!user) return <div className="tile tile-white"><NeedsAccount /></div>;
  const missing = missingServices();
  const [today, profile, questions, past, limit, left] = await Promise.all([
    learnerToday(),
    readProfile(user.id),
    readQuestions(user.id),
    pastTalks(user.id, { take: 3, kind: "interview" }),
    stopped(user, "speaking"),
    minutesLeft(user),
  ]);
  const personal = questions.some((q) => q.source === "resume" || q.source === "job");

  return (
    <>
      {(limit || missing.length > 0) && (
        <div className="mb-7 grid gap-5">
          <MissingKeys names={missing} />
          {limit && <DayLimit reason={limit} />}
        </div>
      )}
      <InterviewSetup
        disabled={missing.length > 0 || Boolean(limit)}
        left={left}
        about={
          profile && personal ? (
            <>Your resume and your goal, {profile.targetRole}</>
          ) : (
            <>
              Common questions.{" "}
              <Link href={profile ? "/profile" : "/welcome"} className="underline underline-offset-4 focus-visible:outline-white">{profile ? "Add your resume" : "Set your goal"}</Link>{" "}
              first to be asked about your own work.
            </>
          )
        }
      >
        <MicCheck />
        {past.length > 0 && (
          <section aria-labelledby="past">
            <div className="flex items-center justify-between gap-4">
              <h2 id="past" className="font-display text-2xl font-extrabold leading-tight">Your last interviews</h2>
              <Link href="/reports?show=interviews" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">See all</Link>
            </div>
            <TalkList talks={past} today={today} />
          </section>
        )}
      </InterviewSetup>
    </>
  );
}
