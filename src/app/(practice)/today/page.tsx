import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { Portrait } from "@/components/look/drawings";
import { Icon } from "@/components/look/icon";
import { Photo } from "@/components/look/photo";
import { SayNow } from "@/components/puzzles/say-now";
import { Bar } from "@/components/quests/bar";
import { QuestList } from "@/components/quests/quest-list";
import { StreakTile } from "@/components/quests/streak";
import { ReportCards } from "@/components/talk/report-cards";
import { CountdownTile } from "@/components/today/countdown-tile";
import { QuickInterview } from "@/components/today/quick-interview";
import { QuickTalk } from "@/components/today/quick-talk";
import { StayFresh } from "@/components/today/stay-fresh";
import { DayLimit } from "@/components/usage/day-limit";
import { requireUser, type User } from "@/lib/accounts/user";
import { missingServices } from "@/lib/connected";
import { readProfile } from "@/lib/profile";
import type { Puzzle } from "@/lib/puzzles/puzzles";
import { morePuzzles, openSet } from "@/lib/puzzles/store";
import { POINTS } from "@/lib/quests/game";
import { openGame } from "@/lib/quests/store";
import { wordFor } from "@/lib/quests/words";
import type { Day } from "@/lib/review";
import { showLongDay } from "@/lib/talk/show";
import { pastTalks } from "@/lib/talk/store";
import { voiceUrl } from "@/lib/talk/voice";
import { learnerGreeting, learnerToday } from "@/lib/today";
import { readCountdown, suggestInterview, suggestTalk } from "@/lib/today-store";
import { stopped } from "@/lib/usage/meter";

export const metadata: Metadata = {
  title: "Today",
  description: "Your plan for today, and the days left until your interview.",
};

export default function Page() {
  return (
    <main className="min-h-[70svh] bg-mist">
      <div className="wrap grid gap-6 pb-14 pt-8">
        <Suspense fallback={<h1 className="font-display text-[clamp(2.125rem,4vw,3.125rem)] font-extrabold leading-tight">Making your plan for today</h1>}>
          <Plan />
        </Suspense>
      </div>
    </main>
  );
}

async function Plan() {
  const user = await requireUser();
  if (!user) return <><h1 className="title">Today</h1><NeedsAccount /></>;
  const today = await learnerToday();
  const [greeting, profile, game, countdown, set, talk, interview, past, limit] = await Promise.all([
    learnerGreeting(),
    readProfile(user.id),
    openGame(user.id, today),
    readCountdown(user.id, today),
    openSet(user.id, today),
    suggestTalk(user.id, today),
    suggestInterview(user.id, today),
    pastTalks(user.id, { take: 3 }),
    stopped(user, "speaking"),
  ]);
  after(() => morePuzzles(user));
  const { streak, points, level, quests, yesterday, challenge } = game;
  const done = quests.filter((q) => q.finished).length;
  const canSpeak = !missingServices().length && !limit;

  return (
    <>
      <StayFresh />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5">
        <div>
          <h1 className="font-display text-[clamp(2.125rem,4vw,3.125rem)] font-extrabold leading-[1.05] tracking-[-0.01em]">{greeting}, {firstName(user)}</h1>
          <p className="mt-1.5 text-[1.1875rem] text-soft">{showLongDay(today)}. {summary(done, quests.length)}</p>
        </div>
        <Link href="/profile" className="btn-quiet">
          <Icon name="target" size={18} />
          {profile ? `Goal: ${profile.targetRole}` : "Set your goal"}
        </Link>
      </div>

      {limit && <DayLimit reason={limit} />}
      <Start talk={talk} interview={interview} canSpeak={canSpeak} />

      <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <section aria-labelledby="plan" className="tile tile-white">
          <div className="flex items-center justify-between gap-3">
            <h2 id="plan" className="font-display text-[1.75rem] font-extrabold leading-tight">Today&rsquo;s three quests</h2>
            <span className="chip bg-interview-soft">{done} of {quests.length} done</span>
          </div>
          {done === 0 && yesterday > 0 && (
            <p className="mt-2 max-w-[60ch] text-soft">
              These are new for today. Yesterday you finished {yesterday === quests.length ? "all three" : `${yesterday} of ${quests.length}`}, and those points are saved.
            </p>
          )}
          <QuestList
            quests={quests}
            talk={
              canSpeak ? (
                <QuickTalk partner={talk.partner.id} topic={talk.topic.id} className="btn-quiet">{game.today.speechMs ? "Go on talking" : "Start talking"}</QuickTalk>
              ) : (
                <Link href="/talk" className="btn-quiet">Open Talk</Link>
              )
            }
          />
        </section>
        <CountdownTile interview={countdown} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Better puzzle={set.puzzles.find((p) => p.own && p.kind === "tiles")} today={today} canSpeak={canSpeak} />
        <StreakTile streak={streak} points={points} level={level}>
          <section aria-labelledby="week" className="mt-5 border-t border-line pt-4.5">
            <h3 id="week" className="font-bold">This week: {challenge.name}</h3>
            <p className="mb-2 flex flex-wrap justify-between gap-x-4 text-[0.9375rem]">
              <span>{challenge.finished ? "Done for this week" : challenge.show(challenge.done)}</span>
              <span className="text-soft">{POINTS.challenge} points, until Sunday</span>
            </p>
            <Bar done={challenge.done} target={challenge.target} label={challenge.name} tone="friend" />
          </section>
        </StreakTile>
      </div>

      <section aria-labelledby="last" className="tile tile-white">
        <div className="flex items-center justify-between gap-3">
          <h2 id="last" className="font-display text-[1.75rem] font-extrabold leading-tight">Your last reports</h2>
          {past.length > 0 && <Link href="/reports" className="btn-quiet shrink-0">See all</Link>}
        </div>
        {past.length > 0 ? (
          <ReportCards talks={past} today={today} />
        ) : (
          <p className="mt-2 max-w-[60ch] text-soft">After your first talk you find here what went well and what to change first.</p>
        )}
      </section>
    </>
  );
}

const firstName = (user: User) => user.name.trim().split(" ")[0];

const summary = (done: number, all: number) =>
  done === all ? "All three quests are done. Well done!" : done ? `${done} of your ${all} quests ${done === 1 ? "is" : "are"} done.` : "Your three quests are ready.";

const BUBBLE = "max-w-[17ch] self-start rounded-[1.375rem_1.375rem_1.375rem_0.25rem] bg-white px-5.5 py-4 font-display text-[clamp(1.375rem,2.3vw,1.875rem)] font-bold leading-[1.18]";

/** Two ways to begin with one tap: a friend on one side of the table, an interviewer on the other. */
function Start({ talk: { partner, topic, opener }, interview: { interviewer, length, question }, canSpeak }: {
  talk: Awaited<ReturnType<typeof suggestTalk>>;
  interview: Awaited<ReturnType<typeof suggestInterview>>;
  canSpeak: boolean;
}) {
  return (
    <section aria-label="Start practising" className="grid overflow-hidden rounded-[1.875rem] lg:grid-cols-2">
      <div className="flex flex-col gap-5 bg-friend p-[clamp(1.5rem,3vw,2.5rem)]">
        <p className={BUBBLE}>{opener}</p>
        <div className="flex items-center gap-3.5">
          <Portrait who={partner.id} />
          <p className="leading-snug"><strong className="text-[1.1875rem]">{partner.name}</strong><br />{topic.name}, about 5 minutes</p>
        </div>
        <div className="mt-auto flex flex-wrap gap-2.5">
          {canSpeak && <QuickTalk partner={partner.id} topic={topic.id} className="btn bg-ink"><Icon name="mic" />Talk with {partner.name}</QuickTalk>}
          <Link href="/talk" className="btn bg-friend-mid text-ink">Other topics</Link>
        </div>
      </div>
      <div className="flex flex-col gap-5 bg-interview p-[clamp(1.5rem,3vw,2.5rem)]">
        <p className={`${BUBBLE} max-w-[22ch]`}>{question}</p>
        <div className="flex items-center gap-3.5">
          <Photo who={interviewer.id} className="size-16 rounded-[1.25rem]" />
          <p className="leading-snug"><strong className="text-[1.1875rem]">{interviewer.name}</strong><br />{interviewer.role}, {length.hint}</p>
        </div>
        <div className="mt-auto flex flex-wrap gap-2.5">
          {canSpeak && (
            <QuickInterview interviewer={interviewer.id} length={length.id} className="btn bg-ink"><Icon name="interview" />Meet {interviewer.name}</QuickInterview>
          )}
          <Link href="/interview" className="btn bg-interview-mid text-ink">Choose another</Link>
        </div>
      </div>
    </section>
  );
}

/** One of the learner's own mistakes, put right. New learners get a useful word instead. */
function Better({ puzzle, today, canSpeak }: { puzzle: Puzzle | undefined; today: Day; canSpeak: boolean }) {
  const tile = "tile flex flex-col bg-sun";
  const big = "mt-1.5 font-display text-[clamp(1.625rem,2.8vw,2.25rem)] font-bold leading-[1.14]";
  if (puzzle?.kind !== "tiles") {
    const { word, meaning, example } = wordFor(today);
    return (
      <section aria-labelledby="better" className={tile}>
        <h2 id="better" className="font-bold">A useful word</h2>
        <p className={big}>{word}</p>
        <p className="mt-2">It means: {meaning}.</p>
        <p className="mt-1">&ldquo;{example}&rdquo;</p>
        <p className="mt-auto pt-4"><Link href="/puzzles" className="btn-quiet">Practise more words</Link></p>
      </section>
    );
  }
  return (
    <section aria-labelledby="better" className={tile}>
      <h2 id="better" className="font-bold">Say it the better way</h2>
      <p className={big}>{puzzle.answer}</p>
      <p className="mb-5 mt-2">You said &ldquo;{puzzle.said}&rdquo;. {puzzle.why}</p>
      <div className="mt-auto"><SayNow puzzleId={puzzle.id.replace("fix-", "say-")} voice={voiceUrl("puzzle", puzzle.id)} canSpeak={canSpeak} /></div>
    </section>
  );
}
