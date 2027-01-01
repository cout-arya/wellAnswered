import type { ReactNode } from "react";
import type { DayMark, Game, Streak as StreakData } from "@/lib/quests/game";
import { showDay } from "@/lib/talk/show";
import { Icon } from "../look/icon";
import { Bar } from "./bar";

const MARKS: Record<DayMark["mark"], { says: string; look: string }> = {
  practised: { says: "practised", look: "bg-friend" },
  rest: { says: "rest day", look: "bg-friend-soft text-esh" },
  missed: { says: "no practice", look: "bg-mist" },
  open: { says: "not practised yet", look: "shadow-[inset_0_0_0_2.5px_var(--color-friend)]" },
};

export const streakName = (days: number) => `${days} ${days === 1 ? "day" : "days"} in a row`;

export function streakAdvice({ now, atRisk, week }: StreakData): string {
  if (week.at(-1)!.mark === "practised") return "You practised today. Come back tomorrow to add another day.";
  if (!now) return "Speak in a talk, or finish 5 puzzles, to begin a streak today.";
  if (atRisk) return "You have used your rest day, so practise today to keep your streak.";
  return `Practise today to make it ${now + 1}.`;
}

/** What happened on each of the last 7 days. */
export const Week = ({ week }: Pick<StreakData, "week">) => (
  <ol className="mt-4.5 grid grid-cols-7 gap-1.5 sm:gap-2" aria-label="Last 7 days">
    {week.map(({ day, mark }) => (
      <li key={day} className="text-center">
        <span aria-hidden className={`grid h-12 place-items-center rounded-[0.9375rem] text-[0.875rem] font-bold ${MARKS[mark].look}`}>
          {mark === "practised" ? <Icon name="check" size={21} /> : mark === "rest" ? "rest" : ""}
        </span>
        <span aria-hidden className="mt-1 block text-[0.9375rem] text-soft">{showDay(day).slice(0, 3)}</span>
        <span className="sr-only">{showDay(day)}: {MARKS[mark].says}</span>
      </li>
    ))}
  </ol>
);

/** The streak and the points, as one card. */
export const StreakTile = ({ streak, points, level, children }: Pick<Game, "streak" | "points" | "level"> & { children?: ReactNode }) => (
  <section aria-labelledby="streak" className="tile tile-white">
    <div className="flex items-center justify-between gap-3">
      <h2 id="streak" className="font-display text-[1.75rem] font-extrabold leading-tight">{streakName(streak.now)}</h2>
      <span className="chip bg-friend-soft">Level {level.number}</span>
    </div>
    <Week week={streak.week} />
    <p className="mb-4 mt-3.5">{streakAdvice(streak)}</p>
    <p className="mb-1.5 flex flex-wrap justify-between gap-x-4 text-[0.9375rem]">
      <strong data-testid="points">{points.toLocaleString("en-IN")} {points === 1 ? "point" : "points"} so far</strong>
      <span className="text-soft">{level.needs - level.into} more for level {level.number + 1}</span>
    </p>
    <Bar done={level.into} target={level.needs} label={`Points towards level ${level.number + 1}`} tone="ink" />
    {children}
  </section>
);
