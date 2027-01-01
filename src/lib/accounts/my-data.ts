import "server-only";
import { db } from "@/lib/db";

/** Columns that only connect one table to another. They say nothing about the person. */
const omit = { userId: true } as const;

/** Everything the account holds about one person. Sign-in keys are left out, because they open the account. */
export async function readMyData(userId: string) {
  const { sessions, profile, conversations, ...user } = await db().user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      image: true,
      createdAt: true,
      sessions: { select: { createdAt: true, ipAddress: true, userAgent: true }, orderBy: { createdAt: "asc" } },
      profile: { omit },
      conversations: {
        omit,
        orderBy: { startedAt: "asc" },
        include: {
          turns: { omit: { conversationId: true }, orderBy: { position: "asc" } },
          corrections: { omit: { ...omit, conversationId: true }, orderBy: { position: "asc" } },
          attempts: { omit: { ...omit, conversationId: true, baselineId: true, roundsId: true }, orderBy: { createdAt: "asc" } },
        },
      },
      memories: { omit, orderBy: { createdAt: "asc" } },
      stories: { omit, orderBy: { createdAt: "asc" } },
      questions: { omit, orderBy: { createdAt: "asc" } },
      roundSets: { omit, orderBy: { createdAt: "asc" }, include: { attempts: { omit, orderBy: { createdAt: "asc" } } } },
      baselines: { omit, orderBy: { startedAt: "asc" }, include: { attempts: { omit, orderBy: { createdAt: "asc" } } } },
      puzzles: { omit, orderBy: { createdAt: "asc" } },
      puzzleAnswers: { omit, orderBy: { day: "asc" } },
      drills: { omit },
      days: { omit, orderBy: { day: "asc" } },
      usage: { omit, orderBy: { day: "asc" } },
    },
  });
  const { baselines, roundSets, drills, days, usage, ...rest } = user;
  return {
    account: { name: rest.name, email: rest.email, picture: rest.image, createdAt: rest.createdAt, signIns: sessions },
    profile,
    talks: conversations.filter(({ kind }) => kind === "talk"),
    interviews: conversations.filter(({ kind }) => kind === "interview"),
    remembered: rest.memories,
    stories: rest.stories,
    questions: rest.questions,
    threeRounds: roundSets,
    startingTests: baselines,
    puzzles: rest.puzzles,
    puzzleAnswers: rest.puzzleAnswers,
    soundDrills: { drills, days },
    dailyUse: usage,
  };
}
