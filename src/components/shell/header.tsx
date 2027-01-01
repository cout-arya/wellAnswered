import Link from "next/link";
import { Suspense } from "react";
import { accountsReady } from "@/lib/accounts/settings";
import { getUser } from "@/lib/accounts/user";
import { minutesLeft } from "@/lib/usage/meter";
import { Icon } from "../look/icon";
import { Logo } from "../look/logo";
import { NavLink, ProfileLink } from "./nav-link";

const BAR = "wrap flex items-center justify-between gap-x-5";

/** The parts of the landing page that the top links lead to. */
const PARTS = [
  { href: "/#talk", name: "Everyday talk" },
  { href: "/#interviews", name: "Interviews" },
  { href: "/#reports", name: "Reports" },
  { href: "/#questions", name: "Questions" },
];

/** For visitors: what the app is, and a way in. */
export const SiteHeader = () => (
  <header className={`${BAR} min-h-19 sm:min-h-21`}>
    <Logo href="/" large />
    <nav aria-label="Main" className="hidden gap-1.5 lg:flex">
      {PARTS.map(({ href, name }) => (
        <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-md px-3.5 font-bold hover:bg-mist">{name}</Link>
      ))}
    </nav>
    <div className="flex items-center gap-2">
      <Suspense fallback={null}>
        <SignInLink />
      </Suspense>
      <Link href="/start" className="btn min-h-11 rounded-[0.75rem] bg-ink px-3.5 py-1 text-[0.9375rem] leading-tight sm:px-4.5 sm:text-base">Start practising</Link>
    </div>
  </header>
);

/** Learners who are signed in go straight to their plan instead. */
async function SignInLink() {
  const user = await getUser();
  return !user && accountsReady() && (
    <Link href="/sign-in" className="hidden min-h-11 items-center rounded-md px-3.5 font-bold hover:bg-mist sm:inline-flex">Sign in</Link>
  );
}

/** For learners: the five parts of the app, and what is left of today's speaking time. */
export const PracticeHeader = () => (
  <header className="border-b border-line bg-white">
    <div className={`${BAR} min-h-17 lg:min-h-19`}>
      <Logo href="/today" />
      {/* At the bottom of a phone, where a thumb can reach it. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 gap-1 border-t border-line bg-white px-1.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-1 lg:static lg:flex lg:border-0 lg:p-0"
      >
        <NavLink href="/today" icon="today">Today</NavLink>
        <NavLink href="/talk" icon="talk">Talk</NavLink>
        <NavLink href="/interview" also={["/rounds", "/stories", "/questions"]} icon="interview">Interviews</NavLink>
        <NavLink href="/puzzles" icon="puzzles">Puzzles</NavLink>
        <NavLink href="/progress" also={["/reports", "/badges", "/baseline"]} icon="progress">Progress</NavLink>
      </nav>
      <div className="flex items-center gap-2.5">
        <Suspense fallback={null}>
          <TimeLeft />
        </Suspense>
        <Suspense fallback={<ProfileLink />}>
          <Learner />
        </Suspense>
      </div>
    </div>
  </header>
);

const Learner = async () => <ProfileLink initial={(await getUser())?.name.trim()[0]?.toUpperCase()} />;

/** Speaking minutes left today. The owner has no limit. */
async function TimeLeft() {
  const user = await getUser();
  const left = user && (await minutesLeft(user));
  return left !== null && (
    <p className="chip menu-extra hidden bg-mist sm:inline-flex">
      <Icon name="clock" size={17} />
      <span>{left} min left<span className="sr-only"> to speak today</span></span>
    </p>
  );
}
