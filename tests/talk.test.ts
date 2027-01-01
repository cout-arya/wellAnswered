import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { watchForSilence } from "@/components/talk/listen";
import { checkChanges, joinMistakes } from "@/lib/ai/report";
import { continueTalk } from "@/lib/ai/talk";
import { fittingMemories } from "@/lib/talk/memories";
import { confidenceChecks, markMistakes, overused, readAreas, readReasons, type SpokenAnswer } from "@/lib/talk/report";
import { readSounds, weakWords, withoutFillers } from "@/lib/talk/sounds";
import { showDay, showLength } from "@/lib/talk/show";
import { MAX_ANSWERS, PARTNERS, TOPICS } from "@/lib/talk/topics";
import { voiceUrl } from "@/lib/talk/voice";
import { startDatabase } from "./database.mjs";

const fake = vi.hoisted(() => ({
  transcript: "",
  gemini: (() => ({})) as (body: { input: string; response_format: { schema: { properties: object } } }) => unknown,
  inputs: [] as string[],
  heard: [] as { word: string; score: number }[],
}));
vi.mock("@/lib/speech/azure", async (original) => ({ ...(await original<object>()), assessWords: async () => fake.heard }));

let database: Awaited<ReturnType<typeof startDatabase>>;
let db: typeof import("@/lib/db").db;
let store: typeof import("@/lib/talk/store");

const LINE = { reply: "Nice! What did you eat?", starters: ["I ate...", "For lunch"] };
const m = (said: string, better: string, over: object = {}) => ({ line: 1, said, better, kind: "grammar" as const, rule: "past tense", reason: "It is over now.", ...over });
const FOUND = [m("I go to college yesterday", "I went to college yesterday")];
const MISSED = [m("for a long time", "for hours", { kind: "vocabulary", rule: "natural phrase" })];
const OVERVIEW = {
  lines: [
    {
      line: 1,
      repaired: "I went to college yesterday and I met my friends there for a long time.",
      natural: "I went to college yesterday and spent hours with my friends.",
      changes: [
        { said: "I go to college", better: " I went to college ", why: "Yesterday is over, so go becomes went." },
        { said: "for a long time", better: "words that are not in it", why: "x" },
      ],
    },
  ],
  strengths: ["You told your story clearly."],
  swaps: [],
  remember: ["The learner has an exam on Monday."],
};
const LESSON = {
  parts: ["Hello", "The past", "Your task"].map((title) => ({ title, text: `${title}. You said, "I go". Say, "I went".` })),
  sounds: [{ word: "college", like: "KOL-ij", tip: "Start strong." }],
};
type Body = { input: string; response_format: { schema: { properties: object } } };
/** Answers each kind of request the way the real service would. */
const teacher = (body: Body) => {
  const asks = body.response_format.schema.properties;
  if ("mistakes" in asks) return { mistakes: body.input.includes("ALREADY FOUND") ? MISSED : FOUND };
  if ("lines" in asks) return OVERVIEW;
  return "parts" in asks ? LESSON : LINE;
};
const broken = () => new Response("{}", { status: 503 });

beforeAll(async () => {
  database = await startDatabase();
  Object.assign(process.env, { DATABASE_URL: database.url, DEEPGRAM_API_KEY: "d", GEMINI_API_KEY: "g", AZURE_SPEECH_KEY: "a", AZURE_SPEECH_REGION: "test" });
  ({ db } = await import("@/lib/db"));
  store = await import("@/lib/talk/store");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    if (String(input).includes("deepgram")) {
      const words = fake.transcript.split(" ").filter(Boolean).map((word, i) => ({ word, start: i, end: i + 0.5 }));
      return Response.json({ results: { channels: [{ alternatives: [{ transcript: fake.transcript, words }] }] } });
    }
    if (String(input).includes("tts.speech")) return new Response("mp3");
    const body = JSON.parse(String(init!.body));
    fake.inputs.push(body.input);
    const answer = await fake.gemini(body);
    if (answer instanceof Response) return answer;
    return Response.json({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(answer) }] }] });
  });
});
afterAll(async () => {
  await db().$disconnect();
  await database.stop();
});
beforeEach(async () => {
  fake.inputs = [];
  fake.gemini = teacher as typeof fake.gemini;
  fake.heard = [];
  fake.transcript = "I go to college yesterday and I met my friends there for a long time";
  await db().user.deleteMany();
  for (const id of ["asha", "ravi"]) {
    await db().user.create({ data: { id, name: id, email: `${id}@example.com`, emailVerified: true } });
  }
});

const wav = new ArrayBuffer(100);
const start = (userId = "asha", topicId = "food") => store.startTalk(userId, { topicId, partnerId: "dev", day: "2026-12-26" });

describe("voice speed", () => {
  it("is part of the address, and single words stay slower", () => {
    expect(voiceUrl("turn", "a1")).toBe("/api/voice/turn/a1?rate=%2B6%25");
    expect(voiceUrl("word", "a1.0")).toBe("/api/voice/word/a1.0?rate=-8%25");
  });
});

describe("a talk", () => {
  it("opens at once with a ready question, and a different one next time", async () => {
    const first = (await store.readTalk("asha", await start()))!;
    const second = (await store.readTalk("asha", await start()))!;
    expect(first).toMatchObject({ ended: false, partner: { name: "Dev" }, topic: { id: "food" } });
    expect(first.turns[0].text).not.toBe(second.turns[0].text);
    expect(fake.inputs).toEqual([]);
  });
  it("saves what was said and replies with two ways to begin", async () => {
    const id = await start();
    const { turns, last } = (await store.answerInTalk("asha", id, wav, "2026-12-26"))!;
    expect(last).toBe(false);
    // The voice is already on its way, once, and only for its own learner.
    expect(store.voiceOnItsWay("ravi", turns[1].id)).toBeNull();
    expect(await new Response(await store.voiceOnItsWay("asha", turns[1].id)).text()).toBe("mp3");
    expect(store.voiceOnItsWay("asha", turns[1].id)).toBeNull();
    expect(turns).toMatchObject([
      { speaker: "learner", text: fake.transcript, words: 15 },
      { speaker: "partner", text: LINE.reply, starters: ["I ate…", "For lunch…"] },
    ]);
    expect(fake.inputs[0]).toContain(`LEARNER: ${fake.transcript}`);
    expect((await store.readTalk("asha", id))!.turns).toHaveLength(3);
  });
  it("saves nothing when no words were heard, or when the reply fails", async () => {
    const id = await start();
    fake.transcript = "";
    await expect(store.answerInTalk("asha", id, wav, "2026-12-26")).rejects.toThrow("didn't hear any words");
    fake.transcript = "Hello there";
    fake.gemini = () => new Response("{}", { status: 503 });
    await expect(store.answerInTalk("asha", id, wav, "2026-12-26")).rejects.toThrow("Gemini");
    expect((await store.readTalk("asha", id))!.turns).toHaveLength(1);
  });
  it("uses a reply prepared during the pause, and saves nothing until the answer is sent", async () => {
    const id = await start();
    const going = new AbortController().signal;
    await store.prepareEarly("asha", id, "k1", wav, going);
    expect(fake.inputs).toHaveLength(1);
    expect((await store.readTalk("asha", id))!.turns).toHaveLength(1);
    expect((await store.answerInTalk("asha", id, wav, "2026-12-26", "k1"))!.turns[0].text).toBe(fake.transcript);
    expect(fake.inputs).toHaveLength(1);
    expect((await store.readTalk("asha", id))!.turns).toHaveLength(3);
  });
  it("works the answer out again when the early work was dropped, failed or is unknown", async () => {
    const id = await start();
    await store.prepareEarly("asha", id, "k1", wav, AbortSignal.abort());
    // Nothing is asked of Gemini once the learner has gone on speaking.
    expect(fake.inputs).toEqual([]);
    fake.gemini = broken;
    await store.prepareEarly("asha", id, "k2", wav, new AbortController().signal);
    fake.gemini = teacher as typeof fake.gemini;
    for (const [i, key] of ["k1", "k2", "k3"].entries()) {
      expect((await store.answerInTalk("asha", id, wav, "2026-12-26", key))!.turns[1].text).toBe(LINE.reply);
      expect((await store.readTalk("asha", id))!.turns).toHaveLength(3 + i * 2);
    }
  });
  it("says goodbye after the last answer", async () => {
    const id = await start();
    await db().turn.createMany({
      data: Array.from({ length: (MAX_ANSWERS - 1) * 2 }, (_, i) => ({
        conversationId: id, position: i + 1, speaker: i % 2 ? "partner" : "learner", text: "x", starters: [],
      })),
    });
    const result = (await store.answerInTalk("asha", id, wav, "2026-12-26"))!;
    expect(result.last).toBe(true);
    expect(result.turns[1].starters).toEqual([]);
    expect(fake.inputs.at(-1)).toContain("say goodbye");
  });
  it("belongs to one learner", async () => {
    const id = await start();
    const { turns } = (await store.answerInTalk("asha", id, wav, "2026-12-26"))!;
    expect(await store.readTalk("ravi", id)).toBeNull();
    expect(await store.answerInTalk("ravi", id, wav, "2026-12-26")).toBeNull();
    await store.finishTalk("ravi", id);
    expect((await store.readTalk("asha", id))!.ended).toBe(false);
    expect(await store.spokenText("ravi", "turn", turns[1].id)).toBeNull();
    expect(await store.spokenText("asha", "turn", turns[1].id)).toEqual({ text: LINE.reply, voice: PARTNERS[1].voice, inCall: false });
    expect(await store.pastTalks("ravi", { take: 5 })).toEqual([]);
  });
});

describe("after a talk", () => {
  /** Has one short talk and ends it. Returns the ids of the talk and the answer. */
  async function talkOnce() {
    const id = await start();
    const { turns } = (await store.answerInTalk("asha", id, wav, "2026-12-26"))!;
    await store.finishTalk("asha", id);
    return { id, turnId: turns[0].id };
  }

  it("makes the full report once, even if asked twice at the same time", async () => {
    const { id, turnId } = await talkOnce();
    expect(await Promise.all([store.makeReport("asha", id), store.makeReport("asha", id)])).toEqual([true, true]);
    const talk = (await store.readTalk("asha", id))!;
    expect(talk).toMatchObject({ ended: true, praise: OVERVIEW.strengths[0], report: { natural: { [turnId]: OVERVIEW.lines[0].natural } } });
    // Only an explanation with words from the natural way is kept.
    expect(talk.report!.changes).toEqual({ [turnId]: [{ said: "I go to college", better: "I went to college", why: "Yesterday is over, so go becomes went." }] });
    // The natural way is written after the mistakes are found, so that both give the same advice.
    expect(fake.inputs.find((input) => input.includes("WORDS USED OFTEN"))).toContain(`MISTAKES FOUND\nL1: "${FOUND[0].said}" -> "${FOUND[0].better}". ${FOUND[0].reason}\nL1: "${MISSED[0].said}"`);
    // The second look found one more, and both are in the order they were said.
    expect(talk.mistakes.map((x) => [x.turnId, x.kind, x.said])).toEqual([
      [turnId, "grammar", FOUND[0].said],
      [turnId, "vocabulary", MISSED[0].said],
    ]);
    expect(await store.readMemories("asha")).toEqual(OVERVIEW.remember);
    expect(await store.pastTalks("asha", { take: 5 })).toMatchObject([{ topic: "Food", ended: true, mistakes: 2 }]);
  });
  it("writes the lesson after the report, and can say every part aloud", async () => {
    const { id, turnId } = await talkOnce();
    expect(await store.makeLesson("asha", id)).toBe(false);
    fake.heard = [{ word: "college", score: 20 }, { word: "friends", score: 98 }, { word: "yesterday", score: 97 }];
    expect(await store.checkSounds("asha", id, turnId, wav)).toBe(true);
    await store.makeReport("asha", id);
    expect(await store.makeLesson("asha", id)).toBe(true);
    const talk = (await store.readTalk("asha", id))!;
    expect(talk.lesson!.sounds).toEqual(LESSON.sounds);
    // The model never mentioned the unclear word, so a part about it was added.
    expect(talk.lesson!.parts.map((p) => p.title)).toEqual(["Hello", "The past", "Words to say clearly", "Your task"]);
    const say = (who: string, kind: Parameters<typeof store.spokenText>[1], what: string) => store.spokenText(who, kind, what);
    expect((await say("asha", "lesson", `${id}.1`))!.text).toContain("I went");
    expect((await say("asha", "word", `${id}.0`))!.text).toBe("college");
    expect((await say("asha", "natural", turnId))!.text).toBe(OVERVIEW.lines[0].natural);
    expect((await say("asha", "correction", talk.mistakes[0].id))!.text).toBe(FOUND[0].better);
    for (const [kind, what] of [["lesson", `${id}.1`], ["word", `${id}.0`], ["natural", turnId], ["correction", talk.mistakes[0].id]] as const) {
      expect(await say("ravi", kind, what)).toBeNull();
    }
    expect(await say("asha", "lesson", `${id}.99`)).toBeNull();
  });
  it("can carry on after a failure", async () => {
    const { id } = await talkOnce();
    fake.gemini = broken;
    // A report waits a few seconds and tries again. The test does not wait.
    const wait = setTimeout;
    const quick = vi.spyOn(globalThis, "setTimeout").mockImplementation(((run: () => void, ms = 0) => wait(run, Math.min(ms, 20))) as typeof setTimeout);
    await expect(store.makeReport("asha", id)).rejects.toThrow("Gemini");
    quick.mockRestore();
    expect(await store.readTalk("asha", id)).toMatchObject({ ended: true, report: null, mistakes: [] });
    fake.gemini = teacher as typeof fake.gemini;
    expect(await store.makeReport("asha", id)).toBe(true);
  });
  it("gives an older talk a full report without remembering it twice", async () => {
    const { id } = await talkOnce();
    await db().conversation.update({ where: { id }, data: { praise: "Old praise." } });
    await db().correction.create({ data: { userId: "asha", conversationId: id, said: "old", better: "older", reason: "Old." } });
    await store.makeReport("asha", id);
    expect((await store.readTalk("asha", id))!.mistakes).toHaveLength(2);
    expect(await store.readMemories("asha")).toEqual([]);
  });
  it("keeps reports private, and does not report on open or very short talks", async () => {
    const { id, turnId } = await talkOnce();
    expect(await store.makeReport("ravi", id)).toBe(false);
    expect(await store.checkSounds("ravi", id, turnId, wav)).toBe(false);
    expect(await store.pastTalks("ravi", { take: 5 })).toEqual([]);
    const open = await start();
    await store.answerInTalk("asha", open, wav, "2026-12-26");
    expect(await store.makeReport("asha", open)).toBe(false);
    fake.transcript = "Yes I am fine";
    const short = await start();
    await store.answerInTalk("asha", short, wav, "2026-12-26");
    await store.finishTalk("asha", short);
    expect(await store.makeReport("asha", short)).toBe(false);
  });
  it("starts and stays on the chosen topic, and brings up a memory only later", async () => {
    const college = "The learner enjoys their college.";
    await db().memory.createMany({ data: [college, "The learner has a small dog."].map((text) => ({ userId: "asha", text })) });
    const id = await start();
    expect(fake.inputs).toEqual([]);
    expect(TOPICS[1].openers.map((o) => o.text)).toContain((await store.readTalk("asha", id))!.turns[0].text);
    for (let i = 0; i < 5; i++) await store.answerInTalk("asha", id, wav, "2026-12-26");
    const about = (words: string) => fake.inputs.map((input) => input.includes(words));
    expect(about("must be about TOPIC")).toEqual([true, true, true, false, false]);
    // The answer is about college, so only that memory fits.
    expect(about(college)).toEqual([false, false, false, true, true]);
    expect(about("small dog")).not.toContain(true);
  });
  it("keeps only recent memories, and can forget them", async () => {
    await db().memory.createMany({
      data: Array.from({ length: 12 }, (_, i) => ({ userId: "asha", text: `Old fact ${i}`, createdAt: new Date(2026, 0, i + 1) })),
    });
    const { id } = await talkOnce();
    await store.makeReport("asha", id);
    expect(await db().memory.count({ where: { userId: "asha" } })).toBe(12);
    expect((await store.readMemories("asha"))[0]).toBe(OVERVIEW.remember[0]);
    await store.forgetMemories("asha");
    expect(await store.readMemories("asha")).toEqual([]);
  });
});

describe("choosing memories", () => {
  const memories = ["The learner enjoys cooking healthy chicken.", "The learner goes to the gym in the morning.", "The learner likes crime films."];
  const topic = (id: string) => TOPICS.find((t) => t.id === id)!;
  it("keeps only those about what was just said, or about the topic", () => {
    expect(fittingMemories(memories, "The traffic is bad but people are nice.", topic("place"))).toEqual([]);
    expect(fittingMemories(memories, "I like my city in the morning.", topic("place"))).toEqual([]);
    expect(fittingMemories(memories, "In the evening I cook at home.", topic("place"))).toEqual([memories[0]]);
    expect(fittingMemories(memories, "I listen to fast songs in the gym.", topic("fun"))).toEqual([memories[1], memories[2]]);
  });
  it("leaves out one that the partner has already brought up", () => {
    const partner = "Nice! Do you also watch crime movies?";
    expect(fittingMemories(memories, "I play games on my phone.", topic("fun"), partner)).toEqual([]);
    expect(fittingMemories(memories, "I play in the gym.", topic("fun"), partner)).toEqual([memories[1]]);
  });
});

describe("joining mistakes", () => {
  const spoken = [{ id: "a", text: "Yesterday I go there." }, { id: "b", text: "We was late, and we was tired." }];
  const said = (lists: Parameters<typeof joinMistakes>[0]) => joinMistakes(lists, spoken).map((x) => `${x.turnId}: ${x.said}`);
  it("drops what was never said, what changes nothing, and lines that do not exist", () => {
    expect(said([[m("I went", "I go"), m("I go", "i go!"), m("I go", ""), m("I go", "I went", { line: 9 }), m("I go", "I went", { line: 0 }), m("we was late", "we were late")]])).toEqual([]);
  });
  it("counts two about the same words once, keeps separate ones, and puts them in order", () => {
    expect(said([[m("we was late", "we were late", { line: 2 })], [m("was late", "were late", { line: 2 }), m("I go there", "I went there"), m("we was tired", "we were tired", { line: 2 })]])).toEqual(["a: I go there", "b: we was late", "b: we was tired"]);
  });
});

describe("the report", () => {
  const answer = (over: Partial<SpokenAnswer> = {}): SpokenAnswer => ({ speechMs: 30_000, words: 60, longPauses: 1, fillers: 0, repeats: 0, sounds: null, ...over });
  it("marks each mistake where it was said, and keeps the text the same", () => {
    const text = "Well, my mom make rice. My mom make tea, too.";
    const pieces = markMistakes(text, [{ said: "my mom make" }, { said: "My mom make tea" }, { said: "never said" }]);
    expect(pieces.map((p) => p.text).join("")).toBe(text);
    expect(pieces.filter((p) => p.mistake !== undefined)).toEqual([{ text: "my mom make", mistake: 0 }, { text: "My mom make tea", mistake: 1 }]);
  });
  it("explains each mistake with the words of the natural way", () => {
    const text = "After lunch we was watching the match and India win it.";
    const fix = (said: string, better: string) => ({ said, better, reason: `About ${said}` });
    const mistakes = [fix("we was", "we were"), fix("watching the", "watching a"), fix("India win", "India won")];
    const changes = [{ said: "After lunch", better: "Once we ate", why: "Clearer." }, { said: "we was watching the match", better: "we watched a match", why: "It is over." }];
    expect(readReasons(text, mistakes, changes)).toEqual([
      { ...changes[0], mistakes: [] },
      { ...changes[1], mistakes: [0, 1] },
      { said: "India win", better: "India won", why: "About India win", mistakes: [2] },
    ]);
    // Reports from before had no changes.
    expect(readReasons(text, mistakes).map((r) => r.better)).toEqual(["we were", "watching a", "India won"]);
  });
  it("keeps only explanations that quote the answer and its natural way", () => {
    const change = (said: string, better: string, why = "It is over.") => ({ said, better, why });
    const changes = [change("I go", "I went"), change("i go!", "went"), change("we go", "I went"), change("there", "home"), change("go", "went", " "), change("yesterday", "Yesterday")];
    expect(checkChanges(changes, "Yesterday I go there.", "Yesterday I went there.")).toEqual([changes[0]]);
  });
  it("sets levels by counting", () => {
    const grammar = Array.from({ length: 5 }, () => ({ kind: "grammar" as const }));
    const areas = readAreas([answer({ words: 100, speechMs: 45_000, sounds: { score: 90, checked: 50, weak: [{ word: "sauce", score: 20 }] } })], [...grammar, { kind: "vocabulary" }]);
    expect(areas.map((a) => a.level)).toEqual(["Getting there", "Strong", "Getting there", "Strong"]);
    expect(readAreas([answer()], []).find((a) => a.id === "pronunciation")).toMatchObject({ level: null, detail: "Not checked this time" });
  });
  it("checks confidence from pauses, fillers, speed and length", () => {
    expect(confidenceChecks([answer()]).every((c) => c.good)).toBe(true);
    const nervous = confidenceChecks([answer({ speechMs: 10_000, words: 8, longPauses: 2, fillers: 1, repeats: 1 })]);
    expect(nervous.map((c) => c.said)).toEqual(["12 a minute", "12 a minute", "48 words a minute", "10 seconds on average"]);
    expect(nervous.some((c) => c.good)).toBe(false);
  });
  it("finds words used too often, but not common ones", () => {
    expect(overused(["I love chicken and I love rice", "They would love that, they would, they would"])).toEqual([{ word: "love", count: 3 }]);
  });
  it("lists unclear words, but not short words or a recording that does not match", () => {
    const heard = readSounds([{ word: "The", score: 5 }, { word: "Delicious,", score: 14 }, { word: "vegetables", score: 61 }, { word: "delicious", score: 40 }, { word: "coffee", score: 100 }, { word: "kitchen", score: 99 }]);
    expect(heard).toEqual({ score: 63, checked: 5, weak: [{ word: "delicious", score: 14 }] });
    expect(readSounds([{ word: "nothing", score: 10 }, { word: "matches", score: 30 }])).toBeNull();
    expect(weakWords([heard, null, { score: 80, checked: 9, weak: [{ word: "colour", score: 9 }, { word: "delicious", score: 50 }] }]).map((w) => w.word)).toEqual(["colour", "delicious"]);
    expect(withoutFillers("Um, I like, uh, tea and umbrellas.")).toBe("I like, tea and umbrellas.");
  });
});

describe("knowing when the learner has finished", () => {
  let level = 0.002;
  const analyser = {
    fftSize: 8,
    getFloatTimeDomainData: (out: Float32Array) => out.fill(level),
  } as unknown as AnalyserNode;
  const listen = () => {
    const events: string[] = [];
    const stop = watchForSilence(analyser, {
      onDone: () => events.push("done"), onStuck: () => events.push("stuck"),
      onPause: () => events.push("pause"), onResume: () => events.push("resume"),
    });
    return { events, stop };
  };
  const hear = (value: number, ms: number) => {
    level = value;
    vi.advanceTimersByTime(ms);
  };
  beforeEach(() => {
    vi.useFakeTimers();
    level = 0.002;
  });
  afterEach(() => vi.useRealTimers());

  it("waits through a pause of 2.5 seconds, then stops after 3 seconds of silence", () => {
    const { events } = listen();
    hear(0.002, 500);
    hear(0.1, 1000);
    hear(0.002, 2500);
    hear(0.1, 1000);
    expect(events).toEqual(["pause", "resume"]);
    hear(0.002, 2900);
    expect(events).toEqual(["pause", "resume", "pause"]);
    hear(0.002, 200);
    expect(events).toEqual(["pause", "resume", "pause", "done"]);
    hear(0.002, 9000);
    expect(events).toHaveLength(4);
  });
  it("drops the early reply for softly spoken words, but not for a click", () => {
    const { events } = listen();
    hear(0.002, 500);
    hear(0.1, 1000);
    hear(0.002, 1200);
    hear(0.007, 100);
    hear(0.002, 300);
    expect(events).toEqual(["pause"]);
    hear(0.007, 300);
    expect(events).toEqual(["pause", "resume"]);
  });
  it("prepares only a few replies for one answer", () => {
    const { events } = listen();
    for (let i = 0; i < 7; i++) {
      hear(0.1, 500);
      hear(0.002, 1500);
    }
    expect(events.filter((e) => e === "pause")).toHaveLength(4);
  });
  it("offers help once when nothing is said, and never ends the turn", () => {
    const { events } = listen();
    hear(0.002, 30_000);
    expect(events).toEqual(["stuck"]);
  });
  it("is not fooled by a noisy room or a short click", () => {
    const { events } = listen();
    hear(0.02, 2000);
    hear(0.2, 200);
    hear(0.02, 4000);
    expect(events).toEqual([]);
  });
});

describe("asking two models", () => {
  const talk = { partner: PARTNERS[0], topic: TOPICS[0], lines: [{ speaker: "learner" as const, text: "Hi" }], answers: 1, memories: [], last: false };
  const answer = (reply: string) =>
    Response.json({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ ...LINE, reply }) }] }] });
  /** `slow` never answers, `fail` fails at once, and other text is the reply. */
  const models = (first: string, second: string) => {
    const asked: string[] = [];
    fake.gemini = (body) => {
      const { model } = body as unknown as { model: string };
      asked.push(model);
      const how = asked.length === 1 ? first : second;
      if (how === "slow") return new Promise(() => {});
      return how === "fail" ? new Response("{}", { status: 503 }) : answer(how);
    };
    return asked;
  };
  it("does not ask the second when the first is quick", async () => {
    const asked = models("first", "second");
    expect((await continueTalk(talk)).text).toBe("first");
    await new Promise((resolve) => setTimeout(resolve, 1200));
    expect(asked).toHaveLength(1);
  });
  it("uses the second at once after a failure, and soon when the first stalls", async () => {
    let asked = models("fail", "second");
    let started = Date.now();
    expect((await continueTalk(talk)).text).toBe("second");
    expect(Date.now() - started).toBeLessThan(1000);
    asked = models("slow", "second");
    started = Date.now();
    expect((await continueTalk(talk)).text).toBe("second");
    expect(Date.now() - started).toBeGreaterThan(800);
    expect(Date.now() - started).toBeLessThan(2000);
    expect(new Set(asked).size).toBe(2);
  });
});

describe("showing times", () => {
  it("writes lengths and days simply", () => {
    expect([1000, 45_000, 60_000, 200_400].map(showLength)).toEqual(["1 second", "45 seconds", "1 min", "3 min 20 sec"]);
    expect(showDay("2026-12-26")).toMatch(/^Sat,? 26 Dec$/);
  });
});
