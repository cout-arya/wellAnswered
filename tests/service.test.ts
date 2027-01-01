import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeAnalysis, makeSpokenLesson, reviewRound } from "@/lib/ai/make-reports";
import { serviceReady } from "@/lib/ai/service";
import type { SpokenAnswer } from "@/lib/talk/report";

const counted = vi.hoisted(() => ({ requests: 0, models: {} as Record<string, number> }));
vi.mock("@/lib/usage/meter", () => ({
  countRequest: (times = 1) => (counted.requests += times),
  countService: (id: string, amount: number) => (counted.models[id] = (counted.models[id] ?? 0) + amount),
}));

const turns = [
  { id: "a", speaker: "partner" as const, text: "What did you eat?", question: null },
  { id: "b", speaker: "learner" as const, text: "I eat rice.", question: null },
];
// As they come from the database, with things the service must never see.
const facts = {
  background: { id: "p1", userId: "asha-id", targetRole: "Developer", resumeText: "Built a shop.", jobDescription: "", updatedAt: new Date() },
  stories: [{ id: "s1", userId: "asha-id", title: "A", situation: "B", action: "C", result: "D" }],
} as unknown as Parameters<typeof reviewRound>[2];
const plan = [{ type: "hr" as const, text: "Why us?" }];
const used = { requests: 3, models: { "gemini-3.6-flash": 1, "gemini-3.5-flash-lite": 2 } };
const report = { mistakes: [], natural: { b: "I ate rice." }, changes: { b: [{ said: "I eat", better: "I ate", why: "It is over." }] }, strengths: ["Good."], swaps: [], remember: [], interview: null };

describe("the Python service", () => {
  let answer: () => Response | Promise<Response>;
  let asked: { url: string; headers: Headers; body: Record<string, unknown> }[];

  beforeEach(() => {
    asked = [];
    Object.assign(counted, { requests: 0, models: {} });
    vi.stubEnv("AI_SERVICE_URL", "http://ai:8000/");
    vi.stubEnv("AI_SERVICE_KEY", " secret ");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      asked.push({ url: String(input), headers: new Headers(init!.headers), body: init?.body ? JSON.parse(String(init.body)) : {} });
      return answer();
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("makes the report, counts what it used, and never learns who the learner is", async () => {
    answer = () => Response.json({ report, used });
    expect(await makeAnalysis(turns, { plan, facts })).toEqual(report);
    expect(asked[0].url).toBe("http://ai:8000/reports");
    expect(asked[0].headers.get("x-service-key")).toBe("secret");
    expect(asked[0].body).toMatchObject({ turns, interview: { plan, background: { targetRole: "Developer" }, stories: [{ title: "A" }] } });
    expect(JSON.stringify(asked[0].body)).not.toContain("asha-id");
    expect(counted).toEqual(used);
    await makeAnalysis(turns, null);
    expect(asked[1].body.interview).toBeNull();
  });

  it("reviews one answer, and writes the lesson from the numbers only", async () => {
    const review = { answers: { 0: { covered: "partly", note: "Say more.", stronger: "I ate." } }, fixes: [], strengths: [] };
    answer = () => Response.json({ review, used });
    expect(await reviewRound(plan[0], turns, facts)).toEqual(review);

    const lesson = { parts: [{ title: "Hello", text: "Hello there." }], sounds: [] };
    answer = () => Response.json({ lesson, used });
    const spoken = { speechMs: 900, words: 3, longPauses: 0, fillers: 0, repeats: 0, sounds: { weak: [{ word: "rice", score: 30 }], full: "x" } };
    const mistakes = [{ id: "m1", turnId: "b", kind: "grammar" as const, rule: "past", said: "I eat", better: "I ate", reason: "Over." }];
    const about = { strengths: "Good.", mistakes, text: { natural: {}, swaps: [] }, answers: [spoken as unknown as SpokenAnswer] };
    expect(await makeSpokenLesson(about)).toEqual(lesson);
    const { body } = asked[1];
    expect(body.interview).toBeNull();
    expect(body.answers).toEqual([{ ...spoken, sounds: { weak: [{ word: "rice", score: 30 }] } }]);
    expect(body.mistakes).toEqual([{ kind: "grammar", rule: "past", said: "I eat", better: "I ate", reason: "Over." }]);
  });

  it("passes on a problem that the learner can act on, and still counts", async () => {
    answer = () => Response.json({ code: "limit", message: "Try again tomorrow.", used }, { status: 429 });
    await expect(makeAnalysis(turns, null)).rejects.toMatchObject({ code: "limit", message: "Try again tomorrow." });
    expect(counted.requests).toBe(3);
  });

  it("gives one clear message for everything else that can go wrong", async () => {
    const wrong = [
      () => Promise.reject(new TypeError("fetch failed")),
      () => new Response("<html>Bad gateway</html>", { status: 502 }),
      () => Response.json({ detail: "Wrong key." }, { status: 401 }),
      () => Response.json({ code: "wrong_shape", message: "x", fields: ["turns"] }, { status: 422 }),
      () => Response.json({ report: { ...report, natural: 5 }, used }),
    ];
    for (answer of wrong) {
      await expect(makeAnalysis(turns, null)).rejects.toMatchObject({ code: "unavailable", message: expect.stringContaining("Try again in a moment") });
    }
    // The last one did ask Gemini, so it is counted although the answer was useless.
    expect(counted.requests).toBe(3);
  });

  it("is not used without an address, or without a key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    for (const missing of ["AI_SERVICE_URL", "AI_SERVICE_KEY"]) {
      vi.stubEnv(missing, " ");
      await expect(makeAnalysis(turns, null)).rejects.toMatchObject({ code: "not_connected" });
      vi.stubEnv(missing, "http://ai:8000");
    }
    expect(asked).toEqual([]);
  });

  it("is ready only when it accepts the key", async () => {
    answer = () => Response.json({ ready: true });
    expect(await serviceReady()).toBe(true);
    answer = () => Response.json({ detail: "Wrong key." }, { status: 401 });
    expect(await serviceReady()).toBe(false);
    answer = () => Promise.reject(new TypeError("fetch failed"));
    expect(await serviceReady()).toBe(false);
  });
});
