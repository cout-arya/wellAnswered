import { allow, fail } from "@/lib/speech/api";
import { mouthOf } from "@/lib/talk/store";

/** How the interviewer's mouth moves while saying one line. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string; turn: string }> }) {
  const allowed = await allow(request);
  if (allowed.refused) return allowed.refused;
  const { turn } = await params;
  const mouth = allowed.user && (await mouthOf(allowed.user.id, turn));
  return mouth
    ? // Kept as long as the voice itself.
      Response.json(mouth, { headers: { "cache-control": "private, max-age=86400" } })
    : fail(404, "not_found", "There are no lip positions for this line.");
}
