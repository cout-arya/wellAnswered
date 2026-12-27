import "server-only";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { addDays, type Day } from "@/lib/review";
import { DEFAULT_LIMITS, serviceDay, SERVICES, usageDay, type Limits, type Service, type Use } from "./limits";

/**
 * Numbers read a moment ago are used again, so that a reply in a talk does not
 * wait for the database. A limit can therefore be passed by half a minute.
 */
const FRESH_MS = 30_000;
const MOST_KEPT = 1000;

type Kept<T> = { value: Promise<T>; until: number };
// Kept on globalThis because each route can get its own copy of this file.
const kept = ((globalThis as { usage?: Map<string, Kept<unknown>> }).usage ??= new Map());

function fresh<T>(key: string, read: () => Promise<T>): Promise<T> {
  const found = kept.get(key) as Kept<T> | undefined;
  if (found && found.until > Date.now()) return found.value;
  if (kept.size > MOST_KEPT) kept.clear();
  const value = read();
  kept.set(key, { value, until: Date.now() + FRESH_MS });
  // A failure is not kept.
  value.catch(() => kept.delete(key));
  return value;
}

const NOTHING: Use = { speechMs: 0, requests: 0 };
const keyOf = (userId: string, day: Day) => `use ${userId} ${day}`;

/** What one person has used today. */
export function readUse(userId: string): Promise<Use> {
  const day = usageDay();
  return fresh(keyOf(userId, day), async () =>
    (await db().usage.findUnique({ where: { userId_day: { userId, day } }, select: { speechMs: true, requests: true } })) ?? NOTHING,
  );
}

export const readLimits = (): Promise<Limits> =>
  fresh("limits", async () => (await db().limits.findUnique({ where: { id: 1 }, select: { minutes: true, requests: true } })) ?? DEFAULT_LIMITS);

export const limitsInput = z.object({
  minutes: z.coerce.number().int("Use a whole number.").min(1, "Use 1 or more.").max(600, "Use 600 or fewer."),
  requests: z.coerce.number().int("Use a whole number.").min(10, "Use 10 or more.").max(5000, "Use 5,000 or fewer."),
});

export async function saveLimits(limits: Limits) {
  await db().limits.upsert({ where: { id: 1 }, create: { id: 1, ...limits }, update: limits });
  kept.delete("limits");
}

/** Adds what some work used. A problem here must not break the work itself. */
export async function addUse(userId: string, { speechMs, requests, services }: Use & { services: Map<string, number> }) {
  const day = usageDay();
  const rows = [...services].filter(([, amount]) => amount > 0);
  try {
    await Promise.all([
      (speechMs > 0 || requests > 0) &&
        // The account may have been deleted in the meantime.
        db().$executeRaw`
          INSERT INTO "usage" ("userId", "day", "speechMs", "requests")
          SELECT "id", ${day}, ${speechMs}, ${requests} FROM "user" WHERE "id" = ${userId}
          ON CONFLICT ("userId", "day") DO UPDATE
          SET "speechMs" = "usage"."speechMs" + EXCLUDED."speechMs", "requests" = "usage"."requests" + EXCLUDED."requests"`,
      rows.length > 0 &&
        db().$executeRaw`
          INSERT INTO "service_use" ("service", "day", "amount")
          VALUES ${Prisma.join(rows.map(([id, amount]) => Prisma.sql`(${id}, ${serviceDay(id)}, ${amount})`))}
          ON CONFLICT ("service", "day") DO UPDATE SET "amount" = "service_use"."amount" + EXCLUDED."amount"`,
    ]);
  } catch (error) {
    console.error("Counting use failed:", String(error));
  }
  const key = keyOf(userId, day);
  const before = kept.get(key) as Kept<Use> | undefined;
  if (before) {
    kept.set(key, { ...before, value: before.value.then((use) => ({ speechMs: use.speechMs + speechMs, requests: use.requests + requests })) });
  }
}

export type ServiceReport = Service & { used: number };
export type PersonReport = { id: string; name: string; email: string; today: Use; week: Use };

/** Everything on the owner's page. It holds numbers only, never what anyone said. */
export async function readReport(): Promise<{ services: ServiceReport[]; people: PersonReport[]; since: Day | null; limits: Limits }> {
  const today = usageDay();
  const [totals, rows, first, people, limits] = await Promise.all([
    db().serviceUse.findMany(),
    db().usage.findMany({ where: { day: { gte: addDays(today, -6) } } }),
    db().usage.aggregate({ _min: { day: true } }),
    db().user.findMany({ select: { id: true, name: true, email: true }, orderBy: { createdAt: "asc" } }),
    readLimits(),
  ]);
  const add = (all: Use[]): Use =>
    all.reduce((sum, use) => ({ speechMs: sum.speechMs + use.speechMs, requests: sum.requests + use.requests }), NOTHING);
  return {
    services: SERVICES.map((service) => {
      const day = serviceDay(service.id);
      const counts = { day: (d: Day) => d === day, month: (d: Day) => d.slice(0, 7) === day.slice(0, 7), ever: () => true }[service.per];
      return { ...service, used: totals.filter((t) => t.service === service.id && counts(t.day)).reduce((sum, t) => sum + t.amount, 0) };
    }),
    people: people
      .map((person) => {
        const own = rows.filter((row) => row.userId === person.id);
        return { ...person, today: add(own.filter((row) => row.day === today)), week: add(own) };
      })
      .sort((a, b) => b.week.requests - a.week.requests),
    since: first._min.day,
    limits,
  };
}
