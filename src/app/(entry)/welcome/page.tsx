import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { Cafe } from "@/components/look/drawings";
import { Logo } from "@/components/look/logo";
import { GoalForm } from "@/components/profile/goal-form";
import { requireUser } from "@/lib/accounts/user";
import { readProfile } from "@/lib/profile";

export const metadata: Metadata = { title: "Your goal" };

export default function Page() {
  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <main className="flex min-w-0 flex-col gap-6.5 px-[clamp(1.125rem,5vw,4.5rem)] pb-9 pt-5 sm:pt-6 lg:flex-[1.1_1_0]">
        <div className="flex items-center justify-between gap-4">
          <Logo href="/" />
          <Link href="/today" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Skip for now</Link>
        </div>
        <div className="my-auto w-full max-w-150">
          <Suspense fallback={<Title>What are you preparing for?</Title>}>
            <Goal />
          </Suspense>
        </div>
      </main>
      <section
        aria-label="Anu is waiting for you at the table"
        className="-order-1 flex flex-col overflow-hidden bg-friend lg:order-none lg:flex-1"
      >
        <p className="ml-[clamp(1.25rem,3vw,3rem)] mr-5 mt-[clamp(2.5rem,9vh,5.625rem)] hidden max-w-105 self-start rounded-[1.75rem_1.75rem_1.75rem_0.375rem] bg-white px-7 py-6 font-display text-[clamp(1.625rem,2.8vw,2.375rem)] font-extrabold leading-[1.12] lg:block">
          Your first talk can be about your day. It takes three minutes.
        </p>
        <Cafe who="anu" calm className="mt-auto h-[clamp(11rem,44vw,32.5rem)]" />
      </section>
    </div>
  );
}

const Title = ({ children }: { children: string }) => (
  <h1 className="font-display text-[clamp(2.25rem,4.2vw,3.375rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">{children}</h1>
);

async function Goal() {
  const user = await requireUser();
  if (!user) return <><Title>What are you preparing for?</Title><NeedsAccount /></>;
  // A goal that is already set is changed on the Profile page.
  if (await readProfile(user.id)) redirect("/profile");
  return (
    <>
      <Title>{`Hi ${user.name.trim().split(" ")[0]}, what are you preparing for?`}</Title>
      <p className="mb-6.5 mt-2.5 text-[1.1875rem] leading-normal">Your plan is made from these answers. You can change them later.</p>
      <GoalForm goal={null} first />
    </>
  );
}
