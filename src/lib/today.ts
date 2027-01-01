import "server-only";
import { cookies, headers } from "next/headers";
import { dayIn, greetingAt, hourIn } from "@/lib/quests/days";
import type { Day } from "@/lib/review";

/**
 * Today on the learner's own calendar. The browser says which time zone it is in.
 * It has not said so yet on a first visit, and then Vercel's guess from the
 * internet address is used. Without it, a new learner in India would see
 * yesterday's plan until 5:30 in the morning.
 */
export async function learnerToday(): Promise<Day> {
  return dayIn(await learnerZone(), new Date());
}

const learnerZone = async () =>
  (await cookies()).get("zone")?.value ?? (await headers()).get("x-vercel-ip-timezone") ?? undefined;

/** "Good morning", on the learner's own clock. */
export const learnerGreeting = async () => greetingAt(hourIn(await learnerZone(), new Date()));
