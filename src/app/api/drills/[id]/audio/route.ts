import { findDrill } from "@/lib/drills";
import { allow, fail, failFrom } from "@/lib/speech/api";
import { speak } from "@/lib/speech/voice";
import { metered } from "@/lib/usage/meter";

/** Returns a model voice saying the drill in the URL. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const allowed = await allow(request);
  if (allowed.refused) return allowed.refused;

  const drill = findDrill((await params).id);
  if (!drill) return fail(404, "unknown_drill", "This phrase is not in the app.");

  try {
    const say = () => speak(drill.text, { rate: "-15%" });
    return new Response(await (allowed.user ? metered(allowed.user, "asking", say) : say()), {
      headers: {
        "content-type": "audio/mpeg",
        // Saves the free allowance: the browser asks once a month per phrase.
        "cache-control": "private, max-age=2592000",
      },
    });
  } catch (error) {
    return failFrom(error);
  }
}
