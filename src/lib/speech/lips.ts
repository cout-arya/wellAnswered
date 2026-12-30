import "server-only";
import * as sdk from "microsoft-cognitiveservices-speech-sdk";
import type { Mouth } from "@/lib/interview/mouth";
import { countRequest, countService } from "@/lib/usage/meter";
import { azureConnected } from "./azure";
import { script, speak } from "./voice";

/** `mouth` is ready when the whole line has been made, or `null` without lip positions. */
export type Spoken = { audio: ReadableStream<Uint8Array>; mouth: Promise<Mouth | null> };

/** After this long without a sound, the plain voice takes over. */
const FIRST_SOUND_MS = 4_000;
const WHOLE_LINE_MS = 45_000;

function newVoice(): sdk.SpeechSynthesizer {
  const key = process.env.AZURE_SPEECH_KEY!.trim();
  // The address changes only in tests, which use a stand-in.
  const standIn = process.env.AZURE_VOICE_URL;
  const config = standIn
    ? sdk.SpeechConfig.fromHost(new URL(standIn.replace(/^http/, "ws")), key)
    : sdk.SpeechConfig.fromSubscription(key, process.env.AZURE_SPEECH_REGION!.trim());
  config.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Audio24Khz96KBitRateMonoMp3;
  // `null` keeps the sound here instead of looking for a loudspeaker.
  return new sdk.SpeechSynthesizer(config, null as unknown as sdk.AudioConfig);
}

/**
 * A voice that also tells how the mouth moves. Opening it takes about a third of
 * a second, so open it before the words are known. It says one line, and has to
 * be closed if it never speaks.
 */
export function openLips() {
  let voice = azureConnected() ? newVoice() : null;
  if (voice) sdk.Connection.fromSynthesizer(voice).openConnection(undefined, () => {});
  const close = () => {
    voice?.close();
    voice = null;
  };

  return {
    close,
    async say(text: string, manner: { voice: string; rate: string }): Promise<Spoken> {
      const plain = async (counted: boolean): Promise<Spoken> => ({
        audio: await speak(text, manner, { counted }),
        mouth: Promise.resolve(null),
      });
      if (!voice) return plain(false);
      const { ssml, length } = script(text, manner);
      countRequest();
      countService("azure-voice", length);
      try {
        return await sayWithLips(voice, ssml, close);
      } catch (error) {
        console.error("Azure sent no lip positions:", error);
        close();
        return plain(true);
      }
    },
  };
}

/** Resolves with the first sound. The rest follows in the stream. */
function sayWithLips(voice: sdk.SpeechSynthesizer, ssml: string, close: () => void): Promise<Spoken> {
  return new Promise((resolve, reject) => {
    const positions: Mouth = [];
    let started = false;
    let over = false;
    let mouthReady: (mouth: Mouth | null) => void;
    const mouth = new Promise<Mouth | null>((ready) => (mouthReady = ready));
    let sound: ReadableStreamDefaultController<Uint8Array>;
    const audio = new ReadableStream<Uint8Array>({
      start: (controller) => void (sound = controller),
      // The learner went on without listening to the end.
      cancel: () => finish(null),
    });

    function finish(problem: unknown, whole = false) {
      if (over) return;
      over = true;
      clearTimeout(firstSound);
      clearTimeout(wholeLine);
      mouthReady(whole ? positions : null);
      if (whole) sound.close();
      else if (problem) {
        sound.error(problem);
        reject(problem);
      }
      close();
    }
    const firstSound = setTimeout(() => finish(new Error("no sound in time")), FIRST_SOUND_MS);
    const wholeLine = setTimeout(() => finish(new Error("the line took too long")), WHOLE_LINE_MS);

    voice.visemeReceived = (_, { audioOffset, visemeId }) => {
      // Azure counts in steps of 100 nanoseconds.
      positions.push([Math.round(audioOffset / 10_000), visemeId]);
    };
    voice.synthesizing = (_, { result }) => {
      if (over) return;
      sound.enqueue(new Uint8Array(result.audioData));
      if (started) return;
      started = true;
      clearTimeout(firstSound);
      resolve({ audio, mouth });
    };
    voice.speakSsmlAsync(
      ssml,
      (result) => {
        const whole = started && result.reason === sdk.ResultReason.SynthesizingAudioCompleted;
        finish(whole ? null : new Error(result.errorDetails || "Azure stopped early"), whole);
      },
      (error) => finish(new Error(error)),
    );
  });
}
