import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/actions";
import { DeleteAccount } from "@/components/account/delete-account";
import { SubmitButton } from "@/components/account/submit-button";
import { Icon, type IconName } from "@/components/look/icon";
import { ProfileHead } from "@/components/profile/head";
import { MicCheck } from "@/components/profile/mic-check";
import { Choice, DailyMinutes, Switch } from "@/components/settings/choices";
import { Remembered } from "@/components/settings/remembered";
import { KeptRecordings } from "@/components/settings/recordings";
import { Row, Section } from "@/components/settings/section";
import { TodaysUse } from "@/components/usage/todays-use";
import { requireUser } from "@/lib/accounts/user";
import { readProfile } from "@/lib/profile";
import { listMemories } from "@/lib/talk/store";
import { showLongDay } from "@/lib/talk/show";

export const metadata: Metadata = { title: "Settings" };

const PARTS: { id: string; icon: IconName; name: string }[] = [
  { id: "practice", icon: "target", name: "Practice" },
  { id: "voice", icon: "speaker", name: "Voice and microphone" },
  { id: "look", icon: "sun", name: "Look" },
  { id: "privacy", icon: "shield", name: "Privacy and memory" },
  { id: "account", icon: "user", name: "Account" },
];

export default function Page() {
  return (
    <main className="bg-mist">
      <ProfileHead title="Settings" />
      <div className="wrap flex flex-wrap items-start gap-x-8 gap-y-6 pb-16 pt-8">
        <div className="grid min-w-0 flex-[1_1_min(100%,15.5rem)] gap-6 lg:sticky lg:top-6">
          <nav aria-label="Settings" className="flex flex-wrap gap-2 lg:grid lg:gap-0.5">
            {PARTS.map(({ id, icon, name }) => (
              <a key={id} href={`#${id}`} className="flex min-h-11 items-center gap-2.5 rounded-md bg-white px-3.5 font-bold hover:bg-interview-soft lg:min-h-12 lg:gap-3 lg:bg-transparent lg:px-4">
                <Icon name={icon} />
                {name}
              </a>
            ))}
          </nav>
          <Suspense fallback={<div className="tile tile-white min-h-67 lg:min-h-80" />}>
            <Use />
          </Suspense>
        </div>
        <div className="grid min-w-0 flex-[3_1_min(100%,36rem)] gap-5.5">
          <Section id="practice" title="Practice">
            <Suspense fallback={<GoalRows />}>
              <Goal />
            </Suspense>
          </Section>

          <Section id="voice" title="Voice and microphone" blue>
            <Row title="How fast people speak" hint="For friends, interviewers and your mentor.">
              <Choice
                name="speed"
                label="How fast people speak"
                options={[{ id: "slower", name: "Slower" }, { id: "normal", name: "Normal" }, { id: "faster", name: "Faster" }]}
              />
            </Row>
            <Row small title="Listen by itself" hint="The app starts to listen when it is your turn, and stops when you are done.">
              <Switch name="listen" label="Listen by itself" on="on" off="off" />
            </Row>
            <Row small title="Captions in interviews" hint="See each question in writing while you hear it.">
              <Switch name="captions" label="Captions in interviews" on="on" off="off" />
            </Row>
            <MicCheck row />
          </Section>

          <Section id="look" title="Look">
            <Row title="Text size" hint="Changes every page of the app.">
              <Choice
                name="text"
                label="Text size"
                options={[{ id: "normal", name: "Normal" }, { id: "large", name: "Large" }, { id: "largest", name: "Largest" }]}
              />
            </Row>
            <Row small title="Less movement" hint="Stops small moving parts. An interviewer’s face then moves only its lips.">
              <Switch name="movement" label="Less movement" on="less" off="all" />
            </Row>
          </Section>

          <Section id="privacy" title="Privacy and memory">
            <Suspense fallback={<Opening>Opening what your friends remember.</Opening>}>
              <Memory />
            </Suspense>
            <KeptRecordings />
            <Suspense fallback={<CopyRow />}>
              <Copy />
            </Suspense>
          </Section>

          <Section id="account" title="Account">
            <Suspense fallback={<Opening>Opening your account.</Opening>}>
              <Account />
            </Suspense>
          </Section>
          <p className="px-1 text-[0.9375rem] text-soft">
            Voice, captions, text size and movement are saved in this browser only. Your goal is saved in your account.
          </p>
        </div>
      </div>
    </main>
  );
}

const Opening = ({ children }: { children: ReactNode }) => <p className="border-t border-ink/12 py-4">{children}</p>;

async function Use() {
  const user = await requireUser();
  return user && <TodaysUse user={user} />;
}

async function Goal() {
  const user = await requireUser();
  const profile = user && (await readProfile(user.id));
  if (!profile) {
    return (
      <Row title="My goal" hint="Your plan is made from the job you want and the date of your interview.">
        {user && <Link href="/welcome" className="btn-quiet">Set my goal</Link>}
      </Row>
    );
  }
  return (
    <GoalRows
      role={<Link href="/profile" aria-label={`Change my goal: ${profile.targetRole}`} className="btn-quiet max-w-full">{profile.targetRole}</Link>}
      date={
        <Link href="/profile" aria-label={profile.interviewDate ? `Change the date: ${showLongDay(profile.interviewDate)}` : undefined} className="btn-quiet">
          {profile.interviewDate ? showLongDay(profile.interviewDate) : "Add a date"}
        </Link>
      }
      minutes={<DailyMinutes minutes={profile.dailyMinutes} />}
      resume={<Link href="/profile" className="btn-quiet"><Icon name="doc" size={18} />{profile.resumeText || profile.jobDescription ? "Open" : "Add them"}</Link>}
    />
  );
}

/** Keeps the place of a button that is still loading. */
const Waiting = () => <span aria-hidden className="btn-quiet invisible">Opening</span>;

const GoalRows = ({ role = <Waiting />, date = <Waiting />, minutes = <Waiting />, resume = <Waiting /> }: { role?: ReactNode; date?: ReactNode; minutes?: ReactNode; resume?: ReactNode }) => (
  <>
    <Row title="My goal" hint="Your questions are written for this job.">{role}</Row>
    <Row title="Interview date" hint="Your plan gets fuller as the day comes closer.">{date}</Row>
    <Row title="Practice time each day" hint="A small goal that you keep is better than a big one.">{minutes}</Row>
    <Row title="Resume and job post" hint="Saved without your phone number, email and address.">{resume}</Row>
  </>
);

async function Memory() {
  const user = await requireUser();
  return <Remembered memories={user ? await listMemories(user.id) : []} />;
}

async function Copy() {
  const user = await requireUser();
  return user && <CopyRow><a href="/api/my-data" download className="btn-quiet"><Icon name="down" size={18} />Download</a></CopyRow>;
}

const CopyRow = ({ children = <Waiting /> }: { children?: ReactNode }) => (
  <Row title="A copy of my data" hint="Your talks, reports, stories, numbers and everything else in your account, in one file (JSON).">{children}</Row>
);

async function Account() {
  const user = await requireUser();
  if (!user) {
    return (
      <Row title="No account" hint="You are practising without an account, so your progress is saved only in this browser.">
        <Link href="/sign-in" className="btn-quiet">See how to set up sign-in</Link>
      </Row>
    );
  }
  return (
    <>
      <Row title="Signed in with Google" hint={<>{user.name}, <span className="break-all">{user.email}</span></>}>
        <form action={signOut}>
          <SubmitButton className="btn-quiet" waiting="Signing out"><Icon name="out" size={18} />Sign out</SubmitButton>
        </form>
      </Row>
      <Row
        title="Delete account"
        hint="Removes your account, talks, interviews, stories, profile, questions, puzzles and progress, and the recordings in this browser. You can’t undo this."
      >
        <DeleteAccount />
      </Row>
    </>
  );
}
