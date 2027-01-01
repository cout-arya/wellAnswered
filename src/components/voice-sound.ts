import { readPreference, type Value } from "./preferences";

const SPEEDS: Record<Value<"speed">, number> = { slower: 0.85, normal: 1, faster: 1.15 };

/**
 * The sound of something the app says, at the speed chosen in Settings. The
 * pitch stays the same, and no new voice has to be made. Recordings of the
 * learner are never changed.
 */
export function voiceSound(src: string): HTMLAudioElement {
  const audio = new Audio(src);
  // Loading a sound puts the speed back to the default one, so both are set.
  audio.defaultPlaybackRate = audio.playbackRate = SPEEDS[readPreference("speed")];
  return audio;
}
