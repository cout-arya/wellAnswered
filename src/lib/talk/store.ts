import "server-only";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { MENTOR } from "@/lib/ai/lesson";
import { makeAnalysis, makeSpokenLesson } from "@/lib/ai/make-reports";
import { connectGemini } from "@/lib/ai/gemini";
import { continueInterview } from "@/lib/ai/interview";
import { continueTalk } from "@/lib/ai/talk";
import { db } from "@/lib/db";
import type { Mouth } from "@/lib/interview/mouth";
import { findInterviewer, findType, mainAnswer, type Interviewer, type Planned } from "@/lib/interview/plan";
import { readFacts } from "@/lib/interview/stories";
import { sentenceOf } from "@/lib/puzzles/puzzles";
import { findPuzzle } from "@/lib/puzzles/store";
import type { Day } from "@/lib/review";
import { assessWords } from "@/lib/speech/azure";
import { transcribe } from "@/lib/speech/deepgram";
import { openLips } from "@/lib/speech/lips";
import { DEFAULT_FILLERS, measureSpeech } from "@/lib/speech/metrics";
import { NothingHeard } from "@/lib/speech/nothing-heard";
import { connectVoice, speak } from "@/lib/speech/voice";
import { countSpeech } from "@/lib/usage/meter";
import type { Kind, Lesson, Mistake, ReportText, Sounds, SpokenAnswer } from "./report";
import { readSounds, withoutFillers } from "./sounds";
import { findPartner, findTopic, MAX_ANSWERS, openerOf, TOPICS, type Partner, type TalkTurn, type Topic } from "./topics";
import { rateFor, type VoiceKind } from "./voice";
import { waitingRoom } from "./waiting";

const MEMORIES_KEPT = 12;
/** Too little to report on. Corrections here would only discourage. */
const MIN_WORDS_TO_REPORT = 12;

export type StoredTurn = TalkTurn & SpokenAnswer;

export type Talk = {
  id: string;
  /** The topic of a talk, or the type of an interview. */
  topic: Pick<Topic, "name" | "hint">;
  partner: Partner;
  /** Set only for an interview, with its planned questions. */
  interviewer: Interviewer | null;
  plan: Planned[] | null;
  day: Day;
  ended: boolean;
  turns: StoredTurn[];
  /** What went well. */
  praise: string | null;
  mistakes: Mistake[];
  report: ReportText | null;
  lesson: Lesson | null;
};

/** Anyone who speaks for the app: a talk partner or an interviewer. */
const findSpeaker = (id: string): Partner => findInterviewer(id) ?? findPartner(id);

export async function readTalk(userId: string, id: string): Promise<Talk | null> {
  const row = await db().conversation.findFirst({
    where: { id, userId },
    include: {
      turns: { orderBy: { position: "asc" } },
      corrections: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
    },
  });
  if (!row) return null;
  const isInterview = row.kind === "interview";
  return {
    id: row.id,
    topic: isInterview ? findType(row.topic) : (findTopic(row.topic) ?? TOPICS[0]),
    partner: findSpeaker(row.partner),
    interviewer: isInterview ? (findInterviewer(row.partner) ?? null) : null,
    plan: isInterview ? (row.plan as Planned[]) : null,
    day: row.day,
    ended: Boolean(row.endedAt),
    praise: row.praise,
    turns: row.turns.map(({ id, speaker, text, starters, speechMs, words, question, longPauses, fillers, repeats, sounds }) => ({
      id, speaker: speaker as TalkTurn["speaker"], text, starters, speechMs, words, question, longPauses, fillers, repeats,
      sounds: sounds as Sounds | null,
    })),
    mistakes: row.corrections.map(({ id, turnId, kind, rule, said, better, reason }) => ({
      id, turnId, kind: kind as Kind, rule, said, better, reason,
    })),
    report: row.report as ReportText | null,
    lesson: row.lesson as Lesson | null,
  };
}

const spokenTurns = (talk: Talk) => talk.turns.filter((t) => t.speaker === "learner");

/** Starts a talk with a ready question about the topic that was chosen. */
export async function startTalk(
  userId: string,
  { topicId, partnerId, day }: { topicId: string; partnerId: string; day: Day },
): Promise<string> {
  const topic = findTopic(topicId) ?? TOPICS[0];
  const partner = findPartner(partnerId);
  const earlier = await db().conversation.count({ where: { userId, kind: "talk", topic: topic.id } });
  const opener = openerOf(topic, earlier);
  const { id } = await db().conversation.create({
    data: {
      userId,
      topic: topic.id,
      partner: partner.id,
      day,
      turns: { create: { position: 0, speaker: "partner", text: opener.text, starters: opener.starters } },
    },
  });
  return id;
}

type Prepared = {
  said: TalkTurn;
  /** Length of the recording. */
  lengthMs: number;
  measured: Pick<SpokenAnswer, "longPauses" | "fillers" | "repeats">;
  next: TalkTurn;
  position: number;
  last: boolean;
  /** Whether to check how clearly this answer was said. */
  listen: boolean;
};

/** Replies made while the learner was pausing. */
const early = waitingRoom<Prepared | null>("replies", 60_000);
/** Voices already on their way from Azure. One that nobody plays is stopped. */
const voices = waitingRoom<ReadableStream<Uint8Array>>("voices", 60_000, (voice) => {
  voice.then((stream) => stream.cancel()).catch(() => {});
});
/** How the interviewer's mouth moves in a line, for as long as the line may be heard. */
const mouths = waitingRoom<Mouth | null>("mouths", 5 * 60_000);

const ownKey = (userId: string, ...parts: string[]) => [userId, ...parts].join(" ");

/** Says an interviewer's line, and keeps the movement of the mouth for the video call. */
export async function sayInCall(
  userId: string,
  turnId: string,
  { text, voice }: { text: string; voice: string },
  lips = openLips(),
): Promise<ReadableStream<Uint8Array>> {
  const spoken = lips.say(text, { voice, rate: rateFor("turn") });
  const mouth = spoken.then((s) => s.mouth);
  mouths.put(ownKey(userId, turnId), mouth);
  try {
    // An online server may sleep after its reply. This keeps it awake for the voice.
    after(() => mouth.catch(() => {}));
  } catch {
    // Outside a request nothing falls asleep.
  }
  return (await spoken).audio;
}

/** Waits until the line is ready. `null` means the face has to move without it. */
export const mouthOf = async (userId: string, turnId: string): Promise<Mouth | null> =>
  (await mouths.see(ownKey(userId, turnId))?.catch(() => null)) ?? null;

/** Starts on the interviewer's first line, while the page is still opening. */
export async function prepareOpening(userId: string, id: string): Promise<void> {
  const talk = await readTalk(userId, id);
  const [first] = talk?.turns ?? [];
  if (!talk?.interviewer || !first) return;
  voices.put(ownKey(userId, first.id), sayInCall(userId, first.id, { text: first.text, voice: talk.interviewer.voice }));
}

/**
 * Writes down what the learner said and gets the partner's reply, without saving
 * them. The slow steps overlap, because a long wait would break the talk.
 */
async function prepareAnswer(
  userId: string,
  id: string,
  speech: ArrayBuffer,
  dropped?: AbortSignal,
): Promise<Prepared | null> {
  // Counted for the learner once the answer is saved.
  const heard = transcribe(speech, { draft: true });
  // Handled below. This stops a warning if the talk turns out to be over.
  heard.catch(() => {});
  connectGemini();
  connectVoice();
  const [talk, profile, memories] = await Promise.all([
    readTalk(userId, id),
    db().profile.findUnique({ where: { userId } }),
    readMemories(userId),
  ]);
  if (!talk || talk.ended) return null;
  // Opened now, because the words are still being written down.
  const lips = talk.interviewer ? openLips() : undefined;
  try {
    return await prepareReply({ userId, talk, profile, memories, heard, lips, dropped });
  } catch (error) {
    lips?.close();
    throw error;
  }
}

async function prepareReply({ userId, talk, profile, memories, heard, lips, dropped }: {
  userId: string;
  talk: Talk;
  profile: (Parameters<typeof replyTo>[2] & { fillerWords: string[] }) | null;
  memories: string[];
  heard: ReturnType<typeof transcribe>;
  lips?: ReturnType<typeof openLips>;
  dropped?: AbortSignal;
}): Promise<Prepared> {
  const { transcript, words, lengthMs } = await heard;
  dropped?.throwIfAborted();
  if (!transcript.trim()) throw new NothingHeard("I didn't hear any words. Take your time and try again.");
  const { speechMs, words: count, longPauses, fillers, repeats } = measureSpeech(words, profile?.fillerWords ?? DEFAULT_FILLERS);

  // An answer belongs to the question that was asked last.
  const at = talk.turns.at(-1)?.question ?? null;
  const said: TalkTurn = {
    id: randomUUID(), speaker: "learner", text: transcript, starters: [], speechMs, words: count, question: at,
  };
  const reply = await replyTo(talk, said, profile, memories);
  dropped?.throwIfAborted();
  const { last } = reply;
  const next: TalkTurn = {
    id: randomUUID(), speaker: "partner", text: reply.text, starters: last ? [] : reply.starters, speechMs: 0, words: 0,
    question: reply.question,
  };
  // The browser asks for this voice as soon as it has the text.
  const line = { text: next.text, voice: talk.partner.voice };
  voices.put(
    ownKey(userId, next.id),
    lips ? sayInCall(userId, next.id, line, lips) : speak(line.text, { voice: line.voice, rate: rateFor("turn") }),
  );
  return {
    said,
    lengthMs,
    measured: { longPauses, fillers, repeats },
    next,
    position: talk.turns.length,
    last,
    // Interviews are long, and the free Azure plan checks five hours a month. The
    // first answer to each question is enough to find unclear words.
    listen: !talk.plan || !spokenTurns(talk).some((t) => t.question === at),
  };
}

/** The next line of a talk partner or an interviewer. */
async function replyTo(
  talk: Talk,
  said: TalkTurn,
  profile: Parameters<typeof continueInterview>[0]["background"],
  memories: string[],
): Promise<{ text: string; starters: string[]; question: number | null; last: boolean }> {
  const lines = [...talk.turns, said];
  if (talk.plan && talk.interviewer) {
    const next = await continueInterview({
      interviewer: talk.interviewer, plan: talk.plan, lines, at: said.question ?? 0, background: profile,
    });
    return { ...next, starters: [] };
  }
  const answers = spokenTurns(talk).length + 1;
  const last = answers >= MAX_ANSWERS;
  return { ...(await continueTalk({ partner: talk.partner, topic: talk.topic, lines, answers, memories, last })), question: null, last };
}

/** Starts on a reply during a pause. `dropped` ends it if the learner goes on. */
export async function prepareEarly(
  userId: string,
  id: string,
  key: string,
  speech: ArrayBuffer,
  dropped: AbortSignal,
): Promise<void> {
  const work = prepareAnswer(userId, id, speech, dropped);
  early.put(ownKey(userId, id, key), work);
  // A problem here is not shown. The answer is then worked out again.
  await work.catch(() => {});
}

/** Saves what the learner said today and the partner's reply. `key` names early work on it. */
export async function answerInTalk(
  userId: string,
  id: string,
  speech: ArrayBuffer,
  day: Day,
  key?: string | null,
): Promise<{ turns: TalkTurn[]; last: boolean; listen: boolean } | null> {
  const ready = key ? await early.take(ownKey(userId, id, key))?.catch(() => null) : null;
  const prepared = ready ?? (await prepareAnswer(userId, id, speech));
  if (!prepared) return null;
  const { said, lengthMs, measured, next, position, last, listen } = prepared;
  countSpeech(lengthMs);
  // One statement, so both lines are saved or neither is.
  await db().turn.createMany({
    data: [
      { ...said, ...measured, day, conversationId: id, position },
      { ...next, conversationId: id, position: position + 1 },
    ],
  });
  return { turns: [said, next], last, listen };
}

/** The voice for a reply, if it is already on its way. */
export const voiceOnItsWay = (userId: string, turnId: string) =>
  voices.take(ownKey(userId, turnId))?.catch(() => null) ?? null;

/** Ends a talk. Its report is made afterwards, and can be asked for again. */
export async function finishTalk(userId: string, id: string): Promise<void> {
  await db().conversation.updateMany({ where: { id, userId, endedAt: null }, data: { endedAt: new Date() } });
}

/** Checks how clearly one answer was said. The recording is not kept. */
export async function checkSounds(userId: string, id: string, turnId: string, wav: ArrayBuffer): Promise<boolean> {
  const turn = await db().turn.findFirst({
    where: { id: turnId, speaker: "learner", conversation: { id, userId } },
    select: { text: true, sounds: true },
  });
  if (!turn) return false;
  if (turn.sounds) return true;
  const sounds = readSounds(await assessWords(wav, withoutFillers(turn.text)));
  if (sounds) await db().turn.update({ where: { id: turnId }, data: { sounds } });
  return true;
}

export const enoughToReport = (turns: Pick<TalkTurn, "speaker" | "words">[]) =>
  turns.reduce((sum, t) => sum + (t.speaker === "learner" ? t.words : 0), 0) >= MIN_WORDS_TO_REPORT;

/** Finds every mistake in a finished talk and saves the report, once. */
export async function makeReport(userId: string, id: string): Promise<boolean> {
  const talk = await readTalk(userId, id);
  if (!talk?.ended || !enoughToReport(talk.turns)) return false;
  if (talk.report) return true;

  const about = talk.plan ? { plan: talk.plan, facts: await readFacts(userId) } : null;
  const { mistakes, natural, changes, swaps, strengths, remember, interview } = await makeAnalysis(talk.turns, about);
  const report: ReportText = { natural, changes, swaps, ...(interview && { interview: { answers: interview.answers, fixes: interview.fixes } }) };
  await db().$transaction(async (tx) => {
    // Only the first report counts, even if two were being made at once.
    const first = await tx.conversation.updateMany({
      where: { id, userId, report: { equals: Prisma.DbNull } },
      data: { report, praise: (interview?.strengths.length ? interview.strengths : strengths).join(" ") },
    });
    if (!first.count) return;
    // Talks from before full reports had up to three corrections.
    await tx.correction.deleteMany({ where: { conversationId: id } });
    await tx.correction.createMany({
      data: mistakes.map((m, position) => ({ ...m, position, userId, conversationId: id })),
    });
    // Those older talks have already been remembered. Interviews stay out of
    // everyday talks.
    if (talk.praise || talk.plan) return;
    await tx.memory.createMany({ data: remember.map((text) => ({ text, userId })) });
    const old = await tx.memory.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip: MEMORIES_KEPT,
      select: { id: true },
    });
    await tx.memory.deleteMany({ where: { id: { in: old.map((m) => m.id) } } });
  });
  return true;
}

/** The longest answer to each question that was reached. */
export const mainAnswers = (talk: Talk): StoredTurn[] =>
  (talk.plan ?? []).flatMap((_, question) => mainAnswer(talk.turns, question) ?? []);

/** Writes the mentor's lesson about a finished report, once. */
export async function makeLesson(userId: string, id: string): Promise<boolean> {
  const talk = await readTalk(userId, id);
  if (!talk?.report) return false;
  if (talk.lesson) return true;
  const lesson = await makeSpokenLesson({
    strengths: talk.praise ?? "",
    mistakes: talk.mistakes,
    text: talk.report,
    answers: spokenTurns(talk),
    interview: talk.plan ? { plan: talk.plan, main: mainAnswers(talk) } : undefined,
  });
  await db().conversation.updateMany({ where: { id, userId, lesson: { equals: Prisma.DbNull } }, data: { lesson } });
  return true;
}

/** Used in one talk. */
const MEMORIES_USED = 6;

/** Everything that is remembered, newest first. */
export const listMemories = (userId: string, take = MEMORIES_KEPT): Promise<{ id: string; text: string }[]> =>
  db().memory.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take, select: { id: true, text: true } });

export const readMemories = async (userId: string): Promise<string[]> =>
  (await listMemories(userId, MEMORIES_USED)).map((m) => m.text);

/** Forgets one thing, or everything without an `id`. */
export const forgetMemories = (userId: string, id?: string) => db().memory.deleteMany({ where: { userId, id } });

export type PastTalk = {
  id: string;
  interview: boolean;
  topic: string;
  /** The friend or the interviewer. */
  partner: { id: string; name: string };
  day: Day;
  ended: boolean;
  speechMs: number;
  /** `null` until the report is ready. */
  mistakes: number | null;
  /** What went well. */
  praise: string | null;
};

/** How many talks and interviews the learner said something in. */
export async function countTalks(userId: string): Promise<{ talks: number; interviews: number }> {
  const count = (kind: "talk" | "interview") => db().conversation.count({ where: { userId, kind, turns: { some: { speaker: "learner" } } } });
  const [talks, interviews] = await Promise.all([count("talk"), count("interview")]);
  return { talks, interviews };
}

/** Talks and interviews in which the learner said something, newest first. */
export async function pastTalks(
  userId: string,
  { take, skip = 0, kind }: { take: number; skip?: number; kind?: "talk" | "interview" },
): Promise<PastTalk[]> {
  const rows = await db().conversation.findMany({
    where: { userId, kind, turns: { some: { speaker: "learner" } } },
    orderBy: [{ startedAt: "desc" }, { id: "asc" }],
    take,
    skip,
    select: {
      id: true, kind: true, topic: true, partner: true, day: true, endedAt: true, report: true, praise: true,
      turns: { where: { speaker: "learner" }, select: { speechMs: true } },
      _count: { select: { corrections: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    interview: row.kind === "interview",
    topic: row.kind === "interview" ? findType(row.topic).name : (findTopic(row.topic) ?? TOPICS[0]).name,
    day: row.day,
    ended: Boolean(row.endedAt),
    speechMs: row.turns.reduce((sum, t) => sum + t.speechMs, 0),
    mistakes: row.report ? row._count.corrections : null,
    partner: { id: row.partner, name: findSpeaker(row.partner).name },
    praise: row.praise,
  }));
}

/** Text and voice for anything the app says aloud, only for its own learner. */
export async function spokenText(
  userId: string,
  kind: VoiceKind,
  id: string,
): Promise<{ text: string; voice: string; inCall?: boolean } | null> {
  if (kind === "turn") {
    const turn = await db().turn.findFirst({
      where: { id, speaker: "partner", conversation: { userId } },
      include: { conversation: { select: { partner: true } } },
    });
    const partner = turn?.conversation.partner ?? "";
    return turn && { text: turn.text, voice: findSpeaker(partner).voice, inCall: Boolean(findInterviewer(partner)) };
  }
  let text: string | undefined;
  if (kind === "correction") {
    text = (await db().correction.findFirst({ where: { id, userId } }))?.better;
  } else if (kind === "natural") {
    const turn = await db().turn.findFirst({
      where: { id, conversation: { userId } },
      select: { conversation: { select: { report: true } } },
    });
    text = (turn?.conversation.report as ReportText | null)?.natural[id];
  } else if (kind === "stronger") {
    // Numbered by question: "interview id.2".
    const [talkId, number] = id.split(".");
    const talk = await db().conversation.findFirst({ where: { id: talkId, userId }, select: { report: true } });
    text = (talk?.report as ReportText | null | undefined)?.interview?.answers[number]?.stronger;
  } else if (kind === "rounds") {
    const set = await db().roundSet.findFirst({ where: { id, userId }, select: { review: true } });
    text = (set?.review as { stronger: string } | null | undefined)?.stronger;
  } else if (kind === "story") {
    const story = await db().story.findFirst({ where: { id, userId } });
    text = story ? `${story.situation} ${story.action} ${story.result}` : undefined;
  } else if (kind === "puzzle") {
    const puzzle = await findPuzzle(userId, id);
    text = puzzle ? sentenceOf(puzzle) : undefined;
  } else {
    // The mentor's parts and words are numbered: "talk id.2".
    const [talkId, number] = id.split(".");
    const talk = await db().conversation.findFirst({ where: { id: talkId, userId }, select: { lesson: true } });
    const lesson = talk?.lesson as Lesson | null | undefined;
    text = kind === "lesson" ? lesson?.parts[Number(number)]?.text : lesson?.sounds[Number(number)]?.word;
  }
  return text ? { text, voice: MENTOR.voice } : null;
}
