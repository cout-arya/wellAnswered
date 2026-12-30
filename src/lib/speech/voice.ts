import "server-only";
import { ServiceError } from "@/lib/service-error";
import { countRequest, countService } from "@/lib/usage/meter";
import { azureConnected } from "./azure";

type Manner = { voice?: string; rate?: string };

const escapeXml = (text: string) =>
  text.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

// The address changes only in tests, which use a stand-in.
const address = () =>
  process.env.AZURE_VOICE_URL ?? `https://${process.env.AZURE_SPEECH_REGION!.trim()}.tts.speech.microsoft.com`;

/** Connects ahead of time, so that the next voice does not wait for it. */
export const connectVoice = () => {
  if (azureConnected()) void fetch(address(), { method: "HEAD" }).catch(() => {});
};

/** The text as Azure wants it, and how many characters Azure counts. */
export function script(text: string, { voice = "en-IN-NeerjaNeural", rate = "0%" }: Manner) {
  // Azure counts every character inside <voice>.
  const words = `<prosody rate="${rate}">${escapeXml(text)}</prosody>`;
  return {
    length: words.length,
    ssml:
      '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-IN">' +
      `<voice name="${voice}">${words}</voice></speak>`,
  };
}

/**
 * Says `text` in an Indian English voice. Returns the MP3 as a stream, so that
 * it can start playing before the whole sentence is ready.
 */
export async function speak(
  text: string,
  manner: Manner = {},
  /** Set when this line was counted before, and is only being said another way. */
  { counted = false } = {},
): Promise<ReadableStream<Uint8Array>> {
  if (!azureConnected()) {
    throw new ServiceError(
      "not_connected",
      "Azure Speech is not connected. Add the key and region to .env.local, then restart the app.",
    );
  }
  const { ssml, length } = script(text, manner);
  if (!counted) {
    countRequest();
    countService("azure-voice", length);
  }
  let response: Response;
  try {
    response = await fetch(
      `${address()}/cognitiveservices/v1`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY!.trim(),
          "content-type": "application/ssml+xml",
          // S reaches above 8 kHz, so a 16 kHz voice would dull it.
          "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
          "user-agent": "app",
        },
        body: ssml,
        // Covers the whole sound, which can arrive slowly on a weak connection.
        signal: AbortSignal.timeout(45_000),
      },
    );
  } catch (error) {
    console.error("Azure voice request failed:", error);
    throw unavailable();
  }
  if (response.status === 401 || response.status === 403) {
    throw new ServiceError("bad_key", "Azure refused the key. Check the key and region in .env.local.");
  }
  if (response.status === 429) {
    throw new ServiceError("limit", "The Azure limit was reached. Wait a minute and try again.");
  }
  if (!response.ok || !response.body) {
    console.error("Azure voice answered", response.status);
    throw unavailable();
  }
  // Node cancels an unread body once its response is cleared from memory, and a
  // voice can wait a while before it is played. A pipe keeps it alive.
  return response.body.pipeThrough(new TransformStream());
}

const unavailable = () => new ServiceError("unavailable", "The voice could not be played. Try again.");
