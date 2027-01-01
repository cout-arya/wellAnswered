import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { Band, PageHead } from "@/components/look/band";
import { Icon } from "@/components/look/icon";
import { TrendChart } from "@/components/progress/trend-chart";
import { Bar } from "@/components/quests/bar";
import { Medal } from "@/components/quests/medal";
import { Month } from "@/components/quests/month";
import { ProgressNav } from "@/components/shell/section-nav";
import { ReportCards } from "@/components/talk/report-cards";
import { requireUser } from "@/lib/accounts/user";
import { nextBadges, readBadges, type Achievements, type EarnedBadge } from "@/lib/quests/badges";
import { POINTS, type Game } from "@/lib/quests/game";
import { openGame, readAchievements } from "@/lib/quests/store";
import { showLongDay } from "@/lib/talk/show";
import { pastTalks } from "@/lib/talk/store";
import { learnerToday } from "@/lib/today";
import { headline, readTrends, workOnNext, type Trend } from "@/lib/trends";
import { readSpoken, readStart } from "@/lib/trends-store";

export const metadata: Metadata = {
  title: "Progress",
  description: "How your speaking has changed since you began.",
};

export default function Page() {
  return (
    <main>
      <Suspense fallback={<Head title="Your progress">Adding up your practice.</Head>}>
        <Progress />
      </Suspense>
    </main>
  );
}

const Head = ({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) => (
  <PageHead title={title} tone="tint" nav={<ProgressNav />} aside={aside}>{children}</PageHead>
);

async function Progress() {
  const user = await requireUser();
  if (!user) return <><Head title="Your progress">See how your speaking changes, in numbers.</Head><Band><NeedsAccount /></Band></>;
  const today = await learnerToday();
  const [game, spoken, start, talks] = await Promise.all([
    openGame(user.id, today),
    readSpoken(user.id),
    readStart(user.id),
    pastTalks(user.id, { take: 3 }),
  ]);
  const done = await readAchievements(user.id, game);
  const badges = readBadges(done);
  const trends = readTrends(spoken, start);

  return (
    <>
      <Head title={headline(trends) ?? "Your progress"} aside={<Next trends={trends} started={spoken.length > 0} />}>
        These numbers are counted from your recordings, so nobody is guessing.
        {start && ` They begin with your starting test on ${showLongDay(start.day).replace(/^\w+, /, "")}.`}
      </Head>

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-13 py-12">
        {spoken.length > 0 && <Numbers trends={trends} />}

        <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-[1.35fr_1.15fr_0.85fr]">
          <Month streak={game.streak} />
          <Level game={game} done={done} />
          <WeekGoal challenge={game.challenge} />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-11 lg:grid-cols-2">
          <section aria-labelledby="badges">
            <h2 id="badges" className="font-display text-[1.75rem] font-extrabold leading-tight">Your next badges</h2>
            <ul className="mt-3">{nextBadges(badges, 3).map((badge) => <NextBadge key={badge.id} badge={badge} />)}</ul>
            <Link href="/badges" className="btn-quiet mt-5">See all badges, {badges.filter((b) => b.earned).length} earned</Link>
          </section>
          {talks.length > 0 && (
            <section aria-labelledby="reports">
              <h2 id="reports" className="font-display text-[1.75rem] font-extrabold leading-tight">Your last reports</h2>
              <ReportCards talks={talks} today={today} rows />
              <Link href="/reports" className="btn-quiet mt-5">See all reports</Link>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

/** The one thing to do, beside the title. */
function Next({ trends, started }: { trends: Trend[]; started: boolean }) {
  const next = workOnNext(trends);
  const [small, big, text, href, action] = next
    ? ["Work on this next", `${next.name}: ${next.now} ${next.unit}`, `${next.advice} Aim for ${next.aim}.`, next.href, next.action]
    : started
      ? ["Every aim is reached", "Try something harder", "Meet a strict interviewer, or give longer answers.", "/interview", "Choose an interview"]
      : ["Work on this next", "Have your first talk", "Your numbers appear here after your first talk of 15 seconds or more.", "/talk", "Start talking"];
  return (
    <section aria-labelledby="next" className="flex-[1_1_22rem] rounded-[1.75rem] bg-friend px-6 py-7 sm:px-7.5">
      <h2 id="next" className="font-bold">{small}</h2>
      <p className="mt-1.5 font-display text-[clamp(1.75rem,3.1vw,2.5rem)] font-extrabold leading-[1.08]">{big}</p>
      <p className="mb-5 mt-2.5">{text}</p>
      <Link href={href} className="btn bg-ink">{action}<Icon name="arrow" /></Link>
    </section>
  );
}

const CHANGES: Record<NonNullable<Trend["change"]>, string> = {
  better: "Better than at the start",
  same: "About the same as at the start",
  worse: "Not as good as at the start yet",
};

/** Every measure over time, and the same numbers as a table. */
const Numbers = ({ trends }: { trends: Trend[] }) => (
  <section aria-labelledby="numbers">
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <h2 id="numbers" className="title">How your speaking has changed</h2>
      <p className="flex gap-5">
        <span className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-full bg-talk" />Talk</span>
        <span className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-full bg-ess" />Interview</span>
      </p>
    </div>
    <ul className="mt-5.5 grid grid-cols-[repeat(auto-fit,minmax(min(26rem,100%),1fr))] gap-5">
      {trends.map((trend) => (
        <li key={trend.id} className="tile tile-white">
          <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-1.5">
            <div>
              <h3 className="font-display text-[1.1875rem] font-bold leading-snug">{trend.name}</h3>
              <p className="text-[0.9375rem] text-soft">{standing(trend)}</p>
            </div>
            {trend.now !== null && (
              <p className="leading-tight sm:text-right">
                <span className="font-display text-[2.375rem] font-extrabold leading-none tabular-nums">{trend.now}</span> {trend.unit}
                {trend.start !== null && <span className="block text-[0.9375rem] text-soft">{trend.start} at the start</span>}
              </p>
            )}
          </div>
          {trend.points.length > 1 ? <TrendChart trend={trend} /> : <p className="mt-4 rounded-md bg-mist px-4 py-3.5">A line appears here after two talks with a report.</p>}
        </li>
      ))}
    </ul>
    <details className="mt-4.5">
      <summary className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Show these numbers as a table</summary>
      <div role="region" aria-label="The numbers as a table" tabIndex={0} className="overflow-x-auto pt-2">
        <table className="w-full min-w-[34rem] text-left">
          <caption className="sr-only">Each number at the start, now, and the aim</caption>
          <thead>
            <tr className="border-b-2 border-ink">
              <th scope="col" className="py-2.5 pr-5">What is counted</th>
              <th scope="col" className="py-2.5 pr-5">At the start</th>
              <th scope="col" className="py-2.5 pr-5">Last 3 talks</th>
              <th scope="col" className="py-2.5">Aim</th>
            </tr>
          </thead>
          <tbody>
            {trends.map((trend) => (
              <tr key={trend.id} className="border-b border-line align-top">
                <th scope="row" className="py-3 pr-5 font-normal">{trend.name}, {trend.unit}</th>
                <td className="py-3 pr-5 font-bold">{trend.start ?? "Not counted"}</td>
                <td className="py-3 pr-5 font-bold">{trend.now ?? "Not counted"}</td>
                <td className="py-3">{trend.aim}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  </section>
);

const standing = ({ now, distance, change }: Trend) =>
  now === null ? "No report yet" : distance === 0 ? "You have reached this aim" : change ? CHANGES[change] : "Your first number";

const TILE = "font-display text-[1.75rem] font-extrabold leading-tight";

const Level = ({ game: { level, points, totals }, done }: { game: Game; done: Achievements }) => (
  <section aria-labelledby="level" className="tile flex flex-col bg-ink text-white">
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <h2 id="level" className={TILE}>Level {level.number}</h2>
      <strong>{points.toLocaleString("en-IN")} {points === 1 ? "point" : "points"}</strong>
    </div>
    <div className="mb-2 mt-4"><Bar done={level.into} target={level.needs} label={`Points towards level ${level.number + 1}`} tone="friend" track="bg-white/20" /></div>
    <p className="text-pale">{level.needs - level.into} more points for level {level.number + 1}</p>
    <dl className="my-5 grid grid-cols-2 gap-4">
      {[
        [`${Math.floor(totals.speechMs / 60_000)} min`, "of speaking"],
        [done.talks, done.talks === 1 ? "talk" : "talks"],
        [done.interviews, done.interviews === 1 ? "interview" : "interviews"],
        [totals.puzzles, totals.puzzles === 1 ? "puzzle" : "puzzles"],
      ].map(([count, name]) => (
        <div key={name} className="flex flex-col-reverse border-t border-white/20 pt-3">
          <dt className="text-pale">{name}</dt>
          <dd className="font-display text-[2rem] font-extrabold leading-none tabular-nums">{count}</dd>
        </div>
      ))}
    </dl>
    <p className="mt-auto text-[0.9375rem] text-pale">
      <strong className="text-white">How points work:</strong> {POINTS.minute} for each minute you speak, {POINTS.puzzle} for a puzzle, {POINTS.quest} for a quest and {POINTS.challenge} for the weekly goal.
    </p>
  </section>
);

const WeekGoal = ({ challenge }: Pick<Game, "challenge">) => (
  <section aria-labelledby="week" className="tile flex flex-col bg-interview-soft md:max-xl:col-span-2">
    <h2 id="week" className={TILE}>This week&rsquo;s goal</h2>
    <p className="mt-2">{challenge.name}</p>
    <p className="mb-2.5 mt-auto pt-5">
      <span className="font-display text-[clamp(1.875rem,3vw,2.5rem)] font-extrabold leading-tight">{challenge.finished ? "Done" : challenge.show(challenge.done)}</span>
    </p>
    <Bar done={challenge.done} target={challenge.target} label={challenge.name} tone="strong" track="bg-white" />
    <p className="mt-3.5">{challenge.finished ? `You earned ${POINTS.challenge} points. A new goal starts on Monday.` : `It ends on Sunday and is worth ${POINTS.challenge} points.`}</p>
  </section>
);

const NextBadge = ({ badge }: { badge: EarnedBadge }) => (
  <li className="flex items-center gap-5 border-t border-line py-3.5">
    <Medal badge={badge} className="size-17" />
    <div className="min-w-0 flex-1">
      <h3 className="font-display text-[1.1875rem] font-bold leading-snug">{badge.name}</h3>
      <p className="mb-2 text-[0.9375rem] leading-snug text-soft">{badge.how}</p>
      <Bar done={badge.done} target={badge.target} label={badge.name} tone="ink" />
    </div>
    <strong className="shrink-0">{badge.done} of {badge.target}</strong>
  </li>
);
