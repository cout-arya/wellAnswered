import { allow } from "@/lib/speech/api";
import { readSpeech } from "@/lib/talk/read-speech";
import { prepareEarly } from "@/lib/talk/store";
import { metered } from "@/lib/usage/meter";

/**
 * Starts on a reply while the learner is pausing. Nothing is saved. The answer
 * itself is sent afterwards, and uses this work if nothing more was said.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; key: string }> },
) {
  const allowed = await allow(request);
  if (allowed.refused) return allowed.refused;
  const speech = await readSpeech(request);
  if (speech.refused) return speech.refused;
  const { id, key } = await params;
  const { user } = allowed;
  if (user) {
    // The answer itself tells the learner when a daily limit is reached.
    await metered(user, "speaking", () => prepareEarly(user.id, id, key, speech.audio, request.signal)).catch(() => {});
  }
  return new Response(null, { status: 204 });
}
