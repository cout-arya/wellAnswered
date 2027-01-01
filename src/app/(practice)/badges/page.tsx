import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { Band, PageHead } from "@/components/look/band";
import { Bar } from "@/components/quests/bar";
import { Medal } from "@/components/quests/medal";
import { ProgressNav } from "@/components/shell/section-nav";
import { requireUser } from "@/lib/accounts/user";
import { BADGE_KINDS, nextBadges, readBadges, type BadgeKind, type EarnedBadge } from "@/lib/quests/badges";
import { openGame, readAchievements } from "@/lib/quests/store";
import { learnerToday } from "@/lib/today";

export const metadata: Metadata = { title: "Badges" };

export default function Page() {
  return (
    <main>
      <Suspense fallback={<Head title="Badges" />}>
        <Badges />
      </Suspense>
    </main>
  );
}

const Head = ({ title, aside }: { title: string; aside?: ReactNode }) => (
  <PageHead title={title} tone="tint" nav={<ProgressNav />} aside={aside}>
    You earn these by speaking and by coming back, not by being perfect.
  </PageHead>
);

async function Badges() {
  const user = await requireUser();
  if (!user) return <><Head title="Badges" /><Band><NeedsAccount /></Band></>;
  const badges = readBadges(await readAchievements(user.id, await openGame(user.id, await learnerToday())));
  const [next] = nextBadges(badges, 1);
  return (
    <>
      <Head title={`${countEarned(badges)} of ${badges.length} badges`} aside={next && <NextOne badge={next} />} />
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-11 py-11">
        {(Object.keys(BADGE_KINDS) as BadgeKind[]).map((kind) => <Group key={kind} kind={kind} badges={badges.filter((b) => b.kind === kind)} />)}
      </div>
    </>
  );
}

const countEarned = (badges: EarnedBadge[]) => badges.filter((b) => b.earned).length;

const NextOne = ({ badge }: { badge: EarnedBadge }) => (
  <section aria-labelledby="next" className="flex flex-[1_1_22rem] items-center gap-5 rounded-[1.75rem] bg-ink p-6 text-white sm:gap-6 sm:px-7">
    <div className="shrink-0 rounded-[1.375rem] bg-white p-3"><Medal badge={badge} className="size-19 sm:size-23" /></div>
    <div className="min-w-0 flex-1">
      <p className="text-pale">The next one</p>
      <h2 id="next" className="font-display text-[1.6875rem] font-bold leading-tight">{badge.name}</h2>
      <p className="mb-3 mt-1">{badge.how}</p>
      <Bar done={badge.done} target={badge.target} label={badge.name} tone="friend" track="bg-white/20" />
      <p className="mt-1.5 font-bold">{badge.done} of {badge.target}</p>
    </div>
  </section>
);

const Group = ({ kind, badges }: { kind: BadgeKind; badges: EarnedBadge[] }) => (
  <section aria-labelledby={`badges-${kind}`}>
    <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3">
      <h2 id={`badges-${kind}`} className="font-display text-[1.75rem] font-extrabold leading-tight">{BADGE_KINDS[kind]}</h2>
      <strong>{countEarned(badges)} of {badges.length}</strong>
    </div>
    <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(11rem,46%),1fr))] gap-x-5 gap-y-7">
      {badges.map((badge) => (
        <li key={badge.id}>
          <Medal badge={badge} className="size-26" />
          <h3 className="mt-3.5 font-display text-[1.1875rem] font-bold leading-snug">{badge.name}</h3>
          <p className="mt-0.5 max-w-[24ch] text-[0.9375rem] leading-snug text-soft">{badge.how}</p>
          {badge.earned ? (
            <p className="mt-1.5 text-[0.9375rem] font-bold">Earned</p>
          ) : (
            <div className="mt-2.5 max-w-42">
              <Bar done={badge.done} target={badge.target} label={badge.name} tone="ink" />
              <p className="mt-1.5 text-[0.9375rem] font-bold">{badge.done} of {badge.target}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  </section>
);
