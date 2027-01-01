import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { Band } from "@/components/look/band";
import { Cafe, Portrait } from "@/components/look/drawings";
import { MissingKeys } from "@/components/missing-keys";
import { Memories } from "@/components/talk/memories";
import { TalkList } from "@/components/talk/talk-list";
import { TalkTitle, TopicPicker, type Friends } from "@/components/talk/topic-picker";
import { DayLimit } from "@/components/usage/day-limit";
import { requireUser } from "@/lib/accounts/user";
import { missingServices } from "@/lib/connected";
import { listMemories, pastTalks } from "@/lib/talk/store";
import { PARTNERS } from "@/lib/talk/topics";
import { learnerToday } from "@/lib/today";
import { lastPartner, readOpeners } from "@/lib/today-store";
import { minutesLeft, stopped } from "@/lib/usage/meter";

export const metadata: Metadata = {
  title: "Talk",
  description: "Talk about everyday life with an AI speaking partner.",
};

const FRIENDS: Friends = Object.fromEntries(
  PARTNERS.map(({ id }) => [
    id,
    { portrait: <Portrait who={id} className="size-15.5 rounded-[0.875rem]" />, scene: <Cafe who={id} calm className="aspect-2/1 h-auto" /> },
  ]),
);

export default function Page() {
  return (
    <main>
      <Suspense fallback={<Band tone="friend" className="py-[clamp(2rem,4vw,3.5rem)]"><TalkTitle /></Band>}>
        <Talk />
      </Suspense>
    </main>
  );
}

async function Talk() {
  const user = await requireUser();
  if (!user) return <><Band tone="friend" className="py-[clamp(2rem,4vw,3.5rem)]"><TalkTitle /></Band><Band><NeedsAccount /></Band></>;
  const missing = missingServices();
  const [today, talks, memories, limit, left, openers, partner] = await Promise.all([
    learnerToday(),
    pastTalks(user.id, { take: 3, kind: "talk" }),
    listMemories(user.id),
    stopped(user, "speaking"),
    minutesLeft(user),
    readOpeners(user.id),
    lastPartner(user.id),
  ]);

  return (
    <>
      <TopicPicker
        friends={FRIENDS}
        openers={openers}
        first={partner.id}
        note={left === null ? "Both are AI voices, so you can practise as often as you like." : `Both are AI voices. You can speak for ${left} more ${left === 1 ? "minute" : "minutes"} today.`}
        disabled={missing.length > 0 || Boolean(limit)}
        notice={
          (limit || missing.length > 0) && (
            <div className="mb-9 grid gap-5">
              <MissingKeys names={missing} />
              {limit && <DayLimit reason={limit} />}
            </div>
          )
        }
      />
      <div className="wrap flex flex-wrap items-start gap-x-14 gap-y-10 pb-16 pt-13">
        {talks.length > 0 && (
          <section aria-labelledby="past" className="min-w-0 flex-[1.5_1_20rem] sm:flex-[1.5_1_26rem]">
            <div className="flex items-center justify-between gap-4">
              <h2 id="past" className="font-display text-[1.75rem] font-extrabold leading-tight">Your last talks</h2>
              <Link href="/reports?show=talks" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">See all</Link>
            </div>
            <TalkList talks={talks} today={today} />
          </section>
        )}
        {memories.length > 0 && <div className="min-w-0 flex-[1_1_20rem]"><Memories memories={memories} /></div>}
      </div>
    </>
  );
}
