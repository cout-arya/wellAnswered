import type { Totals } from "./game";

export type Achievements = Totals & {
  talks: number;
  interviews: number;
  stories: number;
  /** The learner's own mistakes that they later put right in a puzzle. */
  fixed: number;
};

/** What a badge is for. Each kind has its own shape. */
export const BADGE_KINDS = { speaking: "Speaking", interviews: "Interviews", puzzles: "Puzzles", return: "Coming back" };
export type BadgeKind = keyof typeof BADGE_KINDS;

type Badge = {
  kind: BadgeKind;
  id: string;
  /** Shown inside the badge. */
  sign: string;
  name: string;
  how: string;
  target: number;
  measure: (a: Achievements) => number;
};

const minutes = (a: Achievements) => Math.floor(a.speechMs / 60_000);
const badge = (kind: BadgeKind, id: string, sign: string, name: string, how: string, target: number, measure: Badge["measure"]): Badge => ({
  kind, id, sign, name, how, target, measure,
});

/** Easy ones first. They reward showing up and speaking, never perfect grammar. */
export const BADGES: Badge[] = [
  badge("speaking", "first-talk", "1", "First words", "Have your first talk", 1, (a) => a.talks),
  badge("return", "full-1", "3/3", "Full day", "Finish all three quests in one day", 1, (a) => a.fullDays),
  badge("return", "streak-3", "3", "Three in a row", "Practise 3 days in a row", 3, (a) => a.bestStreak),
  badge("speaking", "speak-10", "10", "Warmed up", "Speak for 10 minutes in total", 10, minutes),
  badge("puzzles", "fixed-5", "5", "Mistake fixer", "Put right 5 of your own mistakes in puzzles", 5, (a) => a.fixed),
  badge("interviews", "interview-1", "1", "In the chair", "Do your first mock interview", 1, (a) => a.interviews),
  badge("puzzles", "puzzles-25", "25", "Puzzle fan", "Finish 25 puzzles", 25, (a) => a.puzzles),
  badge("return", "streak-7", "7", "One week strong", "Practise 7 days in a row", 7, (a) => a.bestStreak),
  badge("return", "week-1", "W", "Week won", "Finish a weekly goal", 1, (a) => a.challenges),
  badge("interviews", "stories-3", "3", "Storyteller", "Save 3 true stories", 3, (a) => a.stories),
  badge("speaking", "speak-60", "1h", "One hour", "Speak for 1 hour in total", 60, minutes),
  badge("speaking", "talks-20", "20", "Good company", "Have 20 talks", 20, (a) => a.talks),
  badge("return", "full-7", "7x", "Seven full days", "Finish all three quests on 7 days", 7, (a) => a.fullDays),
  badge("puzzles", "fixed-30", "30", "Learning from it", "Put right 30 of your own mistakes", 30, (a) => a.fixed),
  badge("interviews", "interview-10", "10", "Interview ready", "Do 10 mock interviews", 10, (a) => a.interviews),
  badge("puzzles", "puzzles-200", "200", "Puzzle master", "Finish 200 puzzles", 200, (a) => a.puzzles),
  badge("return", "streak-30", "30", "A real habit", "Practise 30 days in a row", 30, (a) => a.bestStreak),
  badge("speaking", "speak-300", "5h", "Five hours", "Speak for 5 hours in total", 300, minutes),
];

export type EarnedBadge = Omit<Badge, "measure"> & { done: number; earned: boolean };

export const readBadges = (achievements: Achievements): EarnedBadge[] =>
  BADGES.map(({ measure, ...rest }) => {
    const done = Math.min(rest.target, measure(achievements));
    return { ...rest, done, earned: done >= rest.target };
  });

/** The ones closest to being earned. */
export const nextBadges = (badges: EarnedBadge[], count: number): EarnedBadge[] =>
  badges
    .filter((b) => !b.earned)
    .sort((a, b) => b.done / b.target - a.done / a.target)
    .slice(0, count);
