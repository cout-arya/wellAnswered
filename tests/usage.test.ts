import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { inUnits, serviceDay, SERVICES, usageDay, whyStopped } from "@/lib/usage/limits";
import { startDatabase } from "./database.mjs";

describe("the rules", () => {
  const limits = { minutes: 10, requests: 100 };
  const use = (minutes: number, requests: number) => ({ speechMs: minutes * 60_000, requests });

  it("stops speaking at either limit, other work only at the request limit, and never a report", () => {
    expect(whyStopped("speaking", use(9.9, 99), limits)).toBeNull();
    expect(whyStopped("speaking", use(10, 0), limits)).toContain("10 speaking minutes");
    expect(whyStopped("asking", use(10, 0), limits)).toBeNull();
    for (const work of ["speaking", "asking"] as const) expect(whyStopped(work, use(0, 100), limits)).toContain("100 requests");
    expect(whyStopped("finishing", use(99, 999), limits)).toBeNull();
  });

  it("counts a person's day in India, and Gemini's day where Google resets it", () => {
    const now = new Date("2026-12-27T19:00:00Z");
    expect(usageDay(now)).toBe("2026-12-28");
    expect(serviceDay("gemini-3.6-flash", new Date("2026-12-28T07:59:00Z"))).toBe("2026-12-27");
    expect(serviceDay("gemini-3.6-flash", new Date("2026-12-28T08:00:00Z"))).toBe("2026-12-28");
    expect(serviceDay("azure-voice", now)).toBe("2026-12-27");
  });

  it("shows stored time as minutes", () => {
    const check = SERVICES.find((s) => s.id === "azure-check")!;
    expect(inUnits(check, 90_000)).toBe(1.5);
  });

  it("makes the first email in the older setting the owner, unless others are named", async () => {
    const { isOwner } = await import("@/lib/accounts/settings");
    vi.stubEnv("ALLOWED_EMAILS", "Me@example.com, you@example.com");
    expect(["me@example.com", "you@example.com"].map(isOwner)).toEqual([true, false]);
    vi.stubEnv("OWNER_EMAILS", "you@example.com");
    expect(["me@example.com", "you@example.com"].map(isOwner)).toEqual([false, true]);
    vi.unstubAllEnvs();
  });
});

describe("counting", () => {
  let database: Awaited<ReturnType<typeof startDatabase>>;
  let db: typeof import("@/lib/db").db;
  let meter: typeof import("@/lib/usage/meter");
  let store: typeof import("@/lib/usage/store");
  let talks: typeof import("@/lib/talk/store");
  const asha = { id: "asha" };
  const wav = new ArrayBuffer(8);
  const usage = () => db().usage.findMany({ orderBy: { userId: "asc" } });
  const used = async () => Object.fromEntries((await db().serviceUse.findMany()).map((s) => [s.service, s.amount]));
  /** Forgets what was read a moment ago, as half a minute later. */
  const later = () => (globalThis as { usage?: Map<string, unknown> }).usage?.clear();

  beforeAll(async () => {
    database = await startDatabase();
    Object.assign(process.env, { DATABASE_URL: database.url, DEEPGRAM_API_KEY: "d", GEMINI_API_KEY: "g", AZURE_SPEECH_KEY: "a", AZURE_SPEECH_REGION: "test" });
    ({ db } = await import("@/lib/db"));
    meter = await import("@/lib/usage/meter");
    store = await import("@/lib/usage/store");
    talks = await import("@/lib/talk/store");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input).includes("deepgram")) {
        const words = [{ word: "I", start: 0, end: 1 }, { word: "eat", start: 1, end: 2 }];
        return Response.json({ metadata: { duration: 7.5 }, results: { channels: [{ alternatives: [{ transcript: "I eat", words }] }] } });
      }
      if (String(input).includes("tts.speech")) return new Response("mp3");
      const text = JSON.stringify({ reply: "What did you eat?", starters: ["I ate", "For lunch"] });
      return Response.json({ steps: [{ type: "model_output", content: [{ type: "text", text }] }] });
    });
  });
  afterAll(async () => {
    await db().$disconnect();
    await database.stop();
  });
  beforeEach(async () => {
    later();
    await db().$transaction([db().user.deleteMany(), db().serviceUse.deleteMany(), db().limits.deleteMany()]);
    await db().user.createMany({ data: ["asha", "ravi"].map((id) => ({ id, name: id, email: `${id}@example.com` })) });
  });

  it("counts an answer once for the learner, although it was also sent early", async () => {
    const id = await talks.startTalk("asha", { topicId: "food", partnerId: "anu", day: "2026-12-27" });
    await meter.metered(asha, "speaking", () => talks.prepareEarly("asha", id, "k1", wav, new AbortController().signal));
    expect(await usage()).toMatchObject([{ userId: "asha", day: usageDay(), speechMs: 0, requests: 2 }]);
    // The learner went on, so the early work is not used and the answer is sent again.
    await meter.metered(asha, "speaking", () => talks.answerInTalk("asha", id, wav, "2026-12-27", "another"));
    expect(await usage()).toMatchObject([{ speechMs: 7500, requests: 4 }]);
    // Early work that fits is used, and costs nothing more.
    await meter.metered(asha, "speaking", () => talks.prepareEarly("asha", id, "k2", wav, new AbortController().signal));
    await meter.metered(asha, "speaking", () => talks.answerInTalk("asha", id, wav, "2026-12-27", "k2"));
    expect(await usage()).toMatchObject([{ speechMs: 15_000, requests: 6 }]);
    const services = await used();
    expect(services).toMatchObject({ deepgram: 22_500, "gemini-3.1-flash-lite": 3 });
    expect(services["azure-voice"]).toBe(3 * '<prosody rate="+6%">What did you eat?</prosody>'.length);
  });

  it("refuses at the limit, but not the owner, and not a report", async () => {
    await store.saveLimits({ minutes: 1, requests: 10 });
    const speak = (person: Parameters<typeof meter.metered>[0], ms: number) => meter.metered(person, "speaking", async () => meter.countSpeech(ms));
    await speak(asha, 59_000);
    await speak(asha, 5_000);
    await expect(speak(asha, 1)).rejects.toMatchObject({ code: "day_limit" });
    expect(await meter.stopped(asha, "speaking")).toContain("1 speaking minutes");
    expect(await meter.stopped(asha, "asking")).toBeNull();
    await meter.metered(asha, "finishing", async () => meter.countRequest());
    await speak({ id: "ravi" }, 1000);
    await speak({ id: "asha", owner: true }, 1000);
    expect(await usage()).toMatchObject([{ userId: "asha", speechMs: 65_000, requests: 1 }, { userId: "ravi", speechMs: 1000 }]);
    later();
    expect(await meter.stopped(asha, "speaking")).toContain("speaking minutes");
  });

  it("counts work that failed, and work done at the same moment", async () => {
    const ask = (fail = false) =>
      meter.metered(asha, "asking", async () => {
        meter.countRequest();
        meter.countService("gemini-3.6-flash", 1);
        await new Promise((resolve) => setTimeout(resolve, 5));
        if (fail) throw new Error("no answer");
      });
    await Promise.all([ask(), ask(), expect(ask(true)).rejects.toThrow("no answer")]);
    expect(await usage()).toMatchObject([{ requests: 3 }]);
    expect(await used()).toEqual({ "gemini-3.6-flash": 3 });
  });

  it("keeps the totals of services when an account is deleted, without a trace of the person", async () => {
    await meter.metered(asha, "asking", async () => {
      meter.countRequest();
      meter.countService("azure-voice", 40);
      await db().user.delete({ where: { id: "asha" } });
    });
    expect(await usage()).toEqual([]);
    expect(await used()).toEqual({ "azure-voice": 40 });
  });

  it("reports each service in its own period, and each person", async () => {
    const [today, month] = [usageDay(), serviceDay("azure-voice").slice(0, 7)];
    await db().serviceUse.createMany({
      data: [
        { service: "azure-voice", day: `${month}-01`, amount: 1000 },
        { service: "azure-voice", day: "2020-01-31", amount: 5000 },
        { service: "deepgram", day: "2020-01-31", amount: 60_000 },
        { service: "gemini-3.6-flash", day: "2020-01-31", amount: 9 },
        { service: "gemini-3.6-flash", day: serviceDay("gemini-3.6-flash"), amount: 4 },
      ],
    });
    await db().usage.createMany({
      data: [{ userId: "ravi", day: today, speechMs: 1000, requests: 5 }, { userId: "ravi", day: "2020-01-01", speechMs: 9000, requests: 90 }],
    });
    const { services, people, since, limits } = await store.readReport();
    expect(Object.fromEntries(services.map((s) => [s.id, s.used]))).toMatchObject({ "azure-voice": 1000, deepgram: 60_000, "gemini-3.6-flash": 4 });
    expect(people.map((p) => [p.id, p.today.requests, p.week.requests])).toEqual([["ravi", 5, 5], ["asha", 0, 0]]);
    expect(since).toBe("2020-01-01");
    expect(limits).toEqual({ minutes: 20, requests: 300 });
  });
});
