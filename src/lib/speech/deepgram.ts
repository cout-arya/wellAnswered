import "server-only";
import { z } from "zod";
import { ServiceError } from "@/lib/service-error";
import { countService, countSpeech } from "@/lib/usage/meter";
import type { SpokenWord } from "./metrics";
import { recordingType } from "./wav";

export const deepgramConnected = () => Boolean(process.env.DEEPGRAM_API_KEY?.trim());

const reply = z.object({
  metadata: z.object({ duration: z.number() }).optional(),
  results: z.object({
    channels: z
      .array(
        z.object({
          alternatives: z
            .array(
              z.object({
                transcript: z.string(),
                words: z
                  .array(z.object({ word: z.string(), start: z.number(), end: z.number() }))
                  .default([]),
              }),
            )
            .min(1),
        }),
      )
      .min(1),
  }),
});

/**
 * Writes down what was said, keeping every "um", with the time of each word.
 * A `draft` may be sent again with more in it, so its time is not counted for
 * the learner yet.
 */
export async function transcribe(
  recording: ArrayBuffer,
  { draft = false }: { draft?: boolean } = {},
): Promise<{ transcript: string; words: SpokenWord[]; lengthMs: number }> {
  if (!deepgramConnected()) {
    throw new ServiceError(
      "not_connected",
      "Deepgram is not connected. Add DEEPGRAM_API_KEY to .env.local, then restart the app.",
    );
  }
  const options = new URLSearchParams({
    model: "nova-3",
    language: "en",
    filler_words: "true",
    punctuate: "true",
    // Keeps recordings out of Deepgram's model training.
    mip_opt_out: "true",
  });
  let response: Response;
  try {
    response = await fetch(
      // The address changes only in tests, which use a stand-in.
      `${process.env.DEEPGRAM_URL ?? "https://api.deepgram.com"}/v1/listen?${options}`,
      {
        method: "POST",
        headers: {
          authorization: `Token ${process.env.DEEPGRAM_API_KEY!.trim()}`,
          "content-type": recordingType(recording) ?? "application/octet-stream",
        },
        body: recording,
        signal: AbortSignal.timeout(30_000),
      },
    );
  } catch (error) {
    console.error("Deepgram request failed:", error);
    throw unavailable();
  }
  if (response.status === 401 || response.status === 403) {
    throw new ServiceError("bad_key", "Deepgram refused the key. Check DEEPGRAM_API_KEY in .env.local.");
  }
  if (response.status === 402 || response.status === 429) {
    throw new ServiceError("limit", "The Deepgram limit was reached. Wait a minute and try again.");
  }
  const body = reply.safeParse(await response.json().catch(() => null));
  if (!response.ok || !body.success) {
    console.error("Deepgram answered", response.status, body.error?.message ?? "");
    throw unavailable();
  }
  const [heard] = body.data.results.channels[0].alternatives;
  const lengthMs = (body.data.metadata?.duration ?? heard.words.at(-1)?.end ?? 0) * 1000;
  countService("deepgram", lengthMs);
  if (!draft) countSpeech(lengthMs);
  return { ...heard, lengthMs };
}

const unavailable = () =>
  new ServiceError("unavailable", "Deepgram did not answer. Your recording is still here, so try again.");
