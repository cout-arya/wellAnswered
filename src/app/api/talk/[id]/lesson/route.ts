import { after } from "next/server";
import { morePuzzles } from "@/lib/puzzles/store";
import { allow, fail, failFrom } from "@/lib/speech/api";
import { makeLesson } from "@/lib/talk/store";
import { metered } from "@/lib/usage/meter";

/** Writes the mentor's lesson about a finished report. Safe to ask for again. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const allowed = await allow(request);
  if (allowed.refused) return allowed.refused;
  if (!allowed.user) return fail(403, "needs_account", "Reports need an account.");
  const { user } = allowed;
  try {
    const { id } = await params;
    if (!(await metered(user, "finishing", () => makeLesson(user.id, id)))) return fail(404, "not_ready", "There is nothing to report on yet.");
    // The report is complete now, so its mistakes can become puzzles.
    after(() => morePuzzles(user));
    return Response.json({ done: true });
  } catch (error) {
    return failFrom(error);
  }
}
