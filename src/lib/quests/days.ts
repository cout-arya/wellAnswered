import type { Day } from "@/lib/review";

const DAY_MS = 86_400_000;

/** Days since 1970, so that days can be counted and compared. */
export const dayNumber = (day: Day): number => {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date) / DAY_MS;
};

export const dayFrom = (number: number): Day => new Date(number * DAY_MS).toISOString().slice(0, 10);

/** Weeks since 1970. Every week starts on Monday, and 1 January 1970 was a Thursday. */
export const weekNumber = (day: Day): number => Math.floor((dayNumber(day) + 3) / 7);

/** The number of the day on which a week starts. */
export const mondayOf = (week: number): number => week * 7 - 3;

/** The learner's calendar day in their time zone, or on this computer when it is not known. */
export function dayIn(zone: string | undefined, now: Date): Day {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA").format(now);
  }
}

/** The hour of the day, from 0 to 23, in the same time zone. */
export function hourIn(zone: string | undefined, now: Date): number {
  const hour = (timeZone?: string) => Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(now));
  try {
    return hour(zone);
  } catch {
    return hour();
  }
}

export const greetingAt = (hour: number) => (hour >= 4 && hour < 12 ? "Good morning" : hour >= 12 && hour < 17 ? "Good afternoon" : "Good evening");
