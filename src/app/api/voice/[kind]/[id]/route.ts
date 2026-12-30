import { allow, fail, failFrom } from "@/lib/speech/api";
import { speak } from "@/lib/speech/voice";
import { sayInCall, spokenText, voiceOnItsWay } from "@/lib/talk/store";
import { rateFor, VOICE_KINDS } from "@/lib/talk/voice";
import { metered } from "@/lib/usage/meter";

/** Says something from a talk or its report aloud. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ kind: string; id: string }> },
) {
  const allowed = await allow(request);
  if (allowed.refused) return allowed.refused;
  const { kind: asked, id } = await params;
  const kind = VOICE_KINDS.find((k) => k === asked);
  if (!allowed.user || !kind) {
    return fail(404, "not_found", "There is nothing to play here.");
  }
  const headers = { "content-type": "audio/mpeg", "cache-control": "private, max-age=86400" };
  const ready = kind === "turn" ? await voiceOnItsWay(allowed.user.id, id) : null;
  if (ready) return new Response(ready, { headers });
  const spoken = await spokenText(allowed.user.id, kind, id);
  if (!spoken) return fail(404, "not_found", "There is nothing to play here.");
  try {
    const { user } = allowed;
    const voice = await metered(user, "asking", () =>
      spoken.inCall ? sayInCall(user.id, id, spoken) : speak(spoken.text, { voice: spoken.voice, rate: rateFor(kind) }),
    );
    return new Response(voice, { headers });
  } catch (error) {
    return failFrom(error);
  }
}
