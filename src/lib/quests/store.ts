import "server-only";
import { readDays } from "@/lib/activity";
import { db } from "@/lib/db";
import { OWN_FIX } from "@/lib/puzzles/puzzles";
import type { Day } from "@/lib/review";
import { countTalks } from "@/lib/talk/store";
import type { Achievements } from "./badges";
import { readGame, type Game } from "./game";

export const openGame = async (userId: string, today: Day): Promise<Game> => readGame(await readDays(userId, today), today);

/** Everything that badges are given for. */
export async function readAchievements(userId: string, game: Game): Promise<Achievements> {
  const [spoken, stories, fixed] = await Promise.all([
    countTalks(userId),
    db().story.count({ where: { userId } }),
    db().puzzleAnswer.findMany({
      where: { userId, right: true, puzzleId: { startsWith: OWN_FIX } },
      distinct: ["puzzleId"],
      select: { puzzleId: true },
    }),
  ]);
  return { ...game.totals, ...spoken, stories, fixed: fixed.length };
}
