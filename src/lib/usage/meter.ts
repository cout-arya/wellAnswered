import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { after } from "next/server";
import { accountsReady } from "@/lib/accounts/settings";
import type { User } from "@/lib/accounts/user";
import { ServiceError } from "@/lib/service-error";
import { whyStopped, type Use, type Work } from "./limits";
import { addUse, readLimits, readUse } from "./store";

/** Who is using the app. The owner has no limit. */
export type Person = Pick<User, "id"> & { owner?: boolean };

type Meter = Use & { services: Map<string, number> };
const meters = new AsyncLocalStorage<Meter>();

/** Why this person has to wait until tomorrow, or `null` when they can go on. */
export async function stopped(person: Person, work: Work): Promise<string | null> {
  if (person.owner || work === "finishing") return null;
  const [use, limits] = await Promise.all([readUse(person.id), readLimits()]);
  return whyStopped(work, use, limits);
}

/** Whole speaking minutes that are left today, or `null` for the owner, who has no limit. */
export async function minutesLeft(person: Person): Promise<number | null> {
  if (person.owner) return null;
  const [use, limits] = await Promise.all([readUse(person.id), readLimits()]);
  return Math.max(0, Math.ceil(limits.minutes - use.speechMs / 60_000));
}

/**
 * Does some work for one person and counts what it uses of the outside services.
 * It is refused when the person has reached a daily limit.
 */
export async function metered<T>(person: Person, work: Work, task: () => Promise<T>): Promise<T> {
  const reason = await stopped(person, work);
  if (reason) throw new ServiceError("day_limit", reason);
  const meter: Meter = { speechMs: 0, requests: 0, services: new Map() };
  try {
    return await meters.run(meter, task);
  } finally {
    // Work that failed has used the services too.
    await later(() => addUse(person.id, meter));
  }
}

/** Runs after the reply was sent, so that nobody waits for it. */
async function later(task: () => Promise<void>) {
  try {
    after(task);
  } catch {
    // Outside a request there is nothing to wait for.
    await task();
  }
}

/** Counts one use of a service, in its own unit. */
export function countService(id: string, amount: number) {
  const meter = meters.getStore();
  if (meter) meter.services.set(id, (meter.services.get(id) ?? 0) + Math.round(amount));
  else if (accountsReady()) console.error(`Use of ${id} was not counted.`);
}

/** Counts something that was asked of an AI model or voice for this person. */
export function countRequest(times = 1) {
  const meter = meters.getStore();
  if (meter) meter.requests += times;
}

/** Counts time that this person spoke. */
export function countSpeech(ms: number) {
  const meter = meters.getStore();
  if (meter) meter.speechMs += Math.round(ms);
}
