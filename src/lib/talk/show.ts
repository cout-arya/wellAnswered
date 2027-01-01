import { dayNumber } from "@/lib/quests/days";
import type { Day } from "@/lib/review";

/** "45 seconds" or "3 min 20 sec". */
export function showLength(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} ${seconds === 1 ? "second" : "seconds"}`;
  const rest = seconds % 60;
  return `${Math.floor(seconds / 60)} min${rest ? ` ${rest} sec` : ""}`;
}

const show = (day: Day, options: Intl.DateTimeFormatOptions) => {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString("en-IN", { ...options, timeZone: "UTC" });
};

export const showDay = (day: Day) => show(day, { weekday: "short", day: "numeric", month: "short" });

/** "Sunday, 10 January" */
export const showLongDay = (day: Day) => `${show(day, { weekday: "long" })}, ${show(day, { day: "numeric", month: "long" })}`;

/** "Today", "Yesterday" or the name of a day in the last week. Older days get their date. */
export function showWhen(day: Day, today: Day): string {
  const ago = dayNumber(today) - dayNumber(day);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  return ago > 1 && ago < 7 ? show(day, { weekday: "long" }) : showDay(day);
}
