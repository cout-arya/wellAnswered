import { dayFrom, dayNumber } from "@/lib/quests/days";
import type { Day } from "@/lib/review";

export type Countdown = {
  /** Days left. `null` without a date, or once the date has passed. */
  days: number | null;
  date: Day | null;
  title: string;
  advice: string;
  /** Practice interviews to do in 7 days, and how many are done. */
  goal: { target: number; done: number } | null;
  /** Every day from today to the interview. Empty while it is far away. */
  calendar: { day: Day; mark: "today" | "practise" | "interview" | null }[];
};

/** More days than this would not fit beside the plan. */
const MOST_DAYS = 14;

/** The days until the interview, with the best days for the practice interviews that are left. */
function calendarFor(today: Day, days: number, left: number): Countdown["calendar"] {
  if (days > MOST_DAYS) return [];
  const space = Math.min(days, 7) / (left + 1);
  const practise = new Set(Array.from({ length: Math.max(0, left) }, (_, i) => Math.round(space * (i + 1))));
  return Array.from({ length: days + 1 }, (_, i) => ({
    day: dayFrom(dayNumber(today) + i),
    mark: i === days ? "interview" : i === 0 ? "today" : practise.has(i) ? "practise" : null,
  }));
}

/** The closer the interview, the more often to practise, until the last days. */
const PACE = [
  { from: 22, target: 1 },
  { from: 8, target: 2 },
  { from: 3, target: 3 },
];

const interviews = (count: number) => (count === 1 ? "practice interview" : "practice interviews");

function adviceFor(days: number, target: number, left: number): string {
  if (left <= 0) return "You have done enough practice interviews for these 7 days. Keep talking a little every day.";
  if (days <= 7) return `Do ${left} more ${interviews(left)} before the day.`;
  return `Do ${target} ${interviews(target)} every 7 days now.`;
}

/** What to do now, from the days left and the practice interviews of the last 7 days. */
export function countdown(date: Day | null, today: Day, done: number): Countdown {
  if (!date) {
    return {
      days: null,
      date,
      title: "When is your interview?",
      advice: "Add the date, and your plan here gets fuller as the day comes closer.",
      goal: null,
      calendar: [],
    };
  }
  const days = dayNumber(date) - dayNumber(today);
  if (days < 0) {
    return { days: null, date, title: "How did it go?", advice: "Your interview date has passed. Add the next one when you know it.", goal: null, calendar: [] };
  }
  if (days === 0) {
    return { days, date, title: "Your interview is today", advice: "Speak slowly, answer first and then explain. You have practised for this.", goal: null, calendar: [] };
  }
  const title = days === 1 ? "Your interview is tomorrow" : `Your interview is in ${days} days`;
  const pace = PACE.find(({ from }) => days >= from);
  if (!pace) return { days, date, title, advice: "Do one short, friendly interview to warm up. Then rest, and sleep well.", goal: null, calendar: calendarFor(today, days, 0) };
  const { target } = pace;
  return {
    days,
    date,
    title,
    advice: adviceFor(days, target, target - done),
    goal: { target, done: Math.min(done, target) },
    calendar: calendarFor(today, days, target - done),
  };
}
