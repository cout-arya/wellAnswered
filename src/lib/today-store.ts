import "server-only";
import { db } from "@/lib/db";
import { countdown, type Countdown } from "@/lib/interview/countdown";
import { INTERVIEWERS, INTRODUCTION, LENGTHS, type Interviewer } from "@/lib/interview/plan";
import { readProfile, readQuestions } from "@/lib/profile";
import { dayNumber } from "@/lib/quests/days";
import { askedTopic } from "@/lib/quests/quests";
import { addDays, type Day } from "@/lib/review";
import { findPartner, openerOf, TOPICS, type Partner, type Topic } from "@/lib/talk/topics";

/** The interview date in the learner's goal, with advice for the days until then. */
export async function readCountdown(userId: string, today: Day): Promise<Countdown> {
  const [profile, done] = await Promise.all([
    readProfile(userId),
    db().conversation.count({
      where: { userId, kind: "interview", day: { gte: addDays(today, -6), lte: today }, turns: { some: { speaker: "learner" } } },
    }),
  ]);
  return countdown(profile?.interviewDate ?? null, today, done);
}

/** A talk to begin with one tap: the last partner, and today's topic or the one talked about least. */
export async function suggestTalk(userId: string, today: Day): Promise<{ partner: Partner; topic: Topic; opener: string }> {
  const [partner, times] = await Promise.all([lastPartner(userId), timesTalked(userId)]);
  const [least] = [...TOPICS].sort((a, b) => times(a) - times(b));
  const topic = askedTopic(today) ?? least;
  return { partner, topic, opener: openerOf(topic, times(topic)).text };
}

export const lastPartner = async (userId: string): Promise<Partner> =>
  findPartner(
    (await db().conversation.findFirst({ where: { userId, kind: "talk" }, orderBy: { startedAt: "desc" }, select: { partner: true } }))?.partner ?? "",
  );

/** The first question that the next talk about each topic begins with, by the topic's id. */
export async function readOpeners(userId: string): Promise<Record<string, string>> {
  const times = await timesTalked(userId);
  return Object.fromEntries(TOPICS.map((topic) => [topic.id, openerOf(topic, times(topic)).text]));
}

async function timesTalked(userId: string): Promise<(topic: Topic) => number> {
  const counts = await db().conversation.groupBy({ by: ["topic"], where: { userId, kind: "talk" }, _count: true });
  return (topic) => counts.find((c) => c.topic === topic.id)?._count ?? 0;
}

/**
 * An interview to begin with one tap: the interviewer met least, and a question
 * that they could ask. The first ones are short.
 */
export async function suggestInterview(
  userId: string,
  today: Day,
): Promise<{ interviewer: Interviewer; length: (typeof LENGTHS)[number]; question: string }> {
  const [counts, questions] = await Promise.all([
    db().conversation.groupBy({ by: ["partner"], where: { userId, kind: "interview" }, _count: true }),
    readQuestions(userId),
  ]);
  const times = (id: string) => counts.find((c) => c.partner === id)?._count ?? 0;
  const [interviewer] = [...INTERVIEWERS].sort((a, b) => times(a.id) - times(b.id));
  const own = questions.filter((q) => q.source !== "starter");
  const question = own.length ? own[dayNumber(today) % own.length].text : INTRODUCTION;
  return { interviewer, length: LENGTHS[counts.length ? 1 : 0], question };
}
