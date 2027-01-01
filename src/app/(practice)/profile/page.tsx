import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { DetailsForm } from "@/components/profile/details-form";
import { GoalForm } from "@/components/profile/goal-form";
import { ProfileHead } from "@/components/profile/head";
import { requireUser } from "@/lib/accounts/user";
import { geminiConnected } from "@/lib/ai/gemini";
import { countWritten, readProfile } from "@/lib/profile";
import { dayNumber } from "@/lib/quests/days";
import { learnerToday } from "@/lib/today";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return (
    <main className="bg-mist">
      <ProfileHead title="Profile" />
      <div className="wrap flex flex-wrap items-start gap-5.5 pb-16 pt-8">
        <div className="grid min-w-0 flex-[2.2_1_min(100%,34rem)] gap-5.5">
          <Suspense fallback={<p className="text-lg">Opening your profile.</p>}>
            <Details />
          </Suspense>
        </div>
        <aside className="grid min-w-0 flex-[1_1_min(100%,20rem)] gap-5.5">
          <Suspense fallback={null}>
            <Gains />
          </Suspense>
          <section aria-labelledby="readers" className="tile bg-interview-soft">
            <h2 id="readers" className="font-display text-2xl font-bold leading-tight">Who uses these texts?</h2>
            <p className="mt-1.5">
              Your interviewers do. Anu and Dev do not know your resume. Google Gemini writes the questions from it, and
              on its free plan Google may use the text to improve its products.
            </p>
          </section>
          <section aria-labelledby="extra" className="px-1.5 py-1">
            <h2 id="extra" className="font-display text-xl font-bold">A small extra: S and SH</h2>
            <p className="mb-3 mt-1">Short drills for people who mix up the two sounds.</p>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/sounds" className="btn-quiet">Practise S and SH</Link>
              <Link href="/sound-test" className="btn-quiet">Open the sound test</Link>
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

async function Details() {
  const user = await requireUser();
  if (!user) return <NeedsAccount />;
  const profile = await readProfile(user.id);
  if (!profile) redirect("/welcome");
  return (
    <>
      <section aria-labelledby="goal" className="tile tile-white">
        <h2 id="goal" className="font-display text-[1.75rem] font-extrabold leading-tight">My goal</h2>
        <p className="mb-5 mt-1">Your plan on the Today page is made from these three things.</p>
        <GoalForm
          goal={{ targetRole: profile.targetRole, interviewDate: profile.interviewDate ?? "", dailyMinutes: String(profile.dailyMinutes) }}
        />
      </section>
      <DetailsForm
        geminiConnected={geminiConnected()}
        saved={{
          resumeText: profile.resumeText,
          jobDescription: profile.jobDescription,
          fillerWords: profile.fillerWords.join(", "),
        }}
      />
    </>
  );
}

/** What the texts on this page have already done for the learner. */
async function Gains() {
  const user = await requireUser();
  if (!user) return null;
  const [profile, written, today] = await Promise.all([readProfile(user.id), countWritten(user.id), learnerToday()]);
  const days = profile?.interviewDate ? dayNumber(profile.interviewDate) - dayNumber(today) : 0;
  const gains = [
    { count: written.resume, text: `${written.resume === 1 ? "question" : "questions"} from your resume` },
    { count: written.job, text: `${written.job === 1 ? "question" : "questions"} from the job post` },
    { count: days, text: `${days === 1 ? "day" : "days"} of practice before your interview` },
  ].filter(({ count }) => count > 0);
  return (
    <section aria-labelledby="gains" className="tile bg-ink text-white">
      <h2 id="gains" className="font-display text-[1.625rem] font-bold leading-tight">What your profile gives you</h2>
      {gains.length > 0 && (
        <ul className="mt-3.5">
          {gains.map(({ count, text }) => (
            <li key={text} className="flex items-baseline gap-3.5 border-t border-white/18 py-3">
              <strong className="font-display text-3xl font-extrabold text-friend">{count}</strong>
              {text}
            </li>
          ))}
        </ul>
      )}
      {written.resume + written.job === 0 && (
        <p className={`text-pale ${gains.length ? "border-t border-white/18 pt-3" : "mt-2"}`}>
          Add your resume, and an interviewer can ask about your own projects.
        </p>
      )}
      <Link href="/questions" className="btn mt-4 w-full bg-white text-ink focus-visible:outline-white">See my questions</Link>
    </section>
  );
}
