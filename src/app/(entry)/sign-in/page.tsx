import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions";
import { SubmitButton } from "@/components/account/submit-button";
import { Entrance } from "@/components/look/drawings";
import { GoogleSign } from "@/components/look/google-sign";
import { Icon, type IconName } from "@/components/look/icon";
import { Logo } from "@/components/look/logo";
import { accountsReady, missingSettings } from "@/lib/accounts/settings";
import { getUser } from "@/lib/accounts/user";

export const metadata: Metadata = { title: "Sign in" };

const PROBLEMS: Record<string, string> = {
  not_verified: "Google has not verified the email of this account. Verify it, or choose another account.",
  access_denied: "Sign-in was cancelled. Try again when you are ready.",
};

const KEPT: { icon: IconName; text: string }[] = [
  { icon: "target", text: "A plan for each day until your interview" },
  { icon: "doc", text: "Every report, with your own mistakes explained" },
  { icon: "again", text: "The same progress on your laptop and your phone" },
];

const BUBBLE = "bg-white px-4.5 py-3 font-display text-[clamp(1.0625rem,1.6vw,1.3125rem)] font-bold leading-tight";

export default function SignIn({ searchParams }: PageProps<"/sign-in">) {
  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <aside className="flex flex-col overflow-hidden bg-[linear-gradient(90deg,var(--color-friend)_50%,var(--color-interview)_50%)] lg:flex-[1.15_1_0]">
        <div className="px-[clamp(1.125rem,3vw,2.5rem)] pt-5 sm:pt-6.5"><Logo href="/" boxed /></div>
        <div className="hidden px-10 pt-[clamp(1.75rem,6vh,4rem)] text-center lg:block">
          <p className="font-display text-[clamp(2.375rem,4.3vw,3.75rem)] font-extrabold leading-[1.02]">Your chair is waiting</p>
          <p className="mx-auto mt-3.5 max-w-[30ch] text-xl font-semibold leading-snug">A few minutes of talking a day is enough to begin.</p>
        </div>
        <div className="mx-auto mt-auto w-full max-w-160 pt-6 lg:max-w-none">
          <div className="relative z-1 mx-auto -mb-6 flex max-w-165 items-end justify-between gap-3 px-5 lg:-mb-11">
            <p className={`${BUBBLE} rounded-[1.125rem_1.125rem_1.125rem_0.25rem]`}>Oh good, you came!</p>
            <p className={`${BUBBLE} rounded-[1.125rem_1.125rem_0.25rem_1.125rem]`}>Please, take a seat.</p>
          </div>
          <Entrance />
        </div>
      </aside>
      <main className="flex items-center justify-center px-[clamp(1.125rem,4vw,3.5rem)] py-[clamp(1.75rem,4vw,3.5rem)] lg:flex-1">
        <div className="w-full max-w-107.5">
          <h1 className="font-display text-[2.375rem] font-extrabold leading-tight">Take your seat</h1>
          <Suspense fallback={<p className="mt-3 text-soft">Checking your account.</p>}>
            <Form searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { error } = await searchParams;
  if (await getUser()) redirect("/start");

  if (!accountsReady()) {
    return (
      <>
        <p className="mt-2 text-soft">
          Sign-in is not set up yet. You can still practise on this computer, and
          your progress is saved in this browser.
        </p>
        {!process.env.VERCEL && (
          <p className="mt-4 text-soft">
            To set it up, follow the README and fill in these settings in{" "}
            <code>.env.local</code>: {missingSettings().join(", ")}.
          </p>
        )}
        <Link href="/sounds" className="btn mt-7 w-full bg-ink">Practise without an account</Link>
      </>
    );
  }

  return (
    <>
      <p className="mt-2 text-soft">
        Sign in with any Google account. If you are new here, this makes your account too.
      </p>
      {error && (
        <p role="alert" className="mt-5 rounded-md bg-friend-soft px-4.5 py-3.5 font-bold">
          {PROBLEMS[String(error)] ?? "Google sign-in did not finish. Try again."}
        </p>
      )}
      <form action={signInWithGoogle} className="mt-6">
        <SubmitButton className="btn w-full bg-ink" waiting="Opening Google">
          <span className="grid size-7 place-items-center rounded-lg bg-white"><GoogleSign /></span>
          Continue with Google
        </SubmitButton>
      </form>
      <div className="mt-7 rounded-lg bg-mist px-5.5 py-5">
        <h2 className="font-display text-lg font-bold">Your account keeps</h2>
        <ul className="mt-3 grid gap-3">
          {KEPT.map(({ icon, text }) => (
            <li key={text} className="flex items-start gap-3 leading-snug">
              <Icon name={icon} className="mt-0.5 text-ess" />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-5 flex items-start gap-2.5 text-[0.9375rem] leading-snug text-soft">
        <Icon name="lock" size={18} />
        <span>
          We keep your words and scores, not your voice. You can delete everything in Settings.{" "}
          <Link href="/privacy" className="font-bold text-ink underline underline-offset-4">Privacy and terms</Link>
        </span>
      </p>
    </>
  );
}
