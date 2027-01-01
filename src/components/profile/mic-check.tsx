"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "../look/icon";
import { closeMicrophone, loudness, openMicrophone, recordClip, RecorderError } from "../recorder";
import { SoundMeter } from "../talk/sound-meter";

const TEST_MS = 3000;
/** Normal speech near the microphone is much louder than this. */
const LOUD_ENOUGH = 0.25;

/** Records three seconds and plays them back, so problems show up early. As a `row`, it is one of the settings. */
export function MicCheck({ row = false }: { row?: boolean }) {
  const [state, setState] = useState<"idle" | "recording" | "played">("idle");
  const [heard, setHeard] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);

  useEffect(
    () => () => {
      player.current?.pause();
      closeMicrophone();
    },
    [],
  );

  async function test() {
    player.current?.pause();
    setError(null);
    let loudest = 0;
    let listening: ReturnType<typeof setInterval> | undefined;
    try {
      await openMicrophone();
      setState("recording");
      listening = setInterval(() => (loudest = Math.max(loudest, loudness())), 60);
      const { wav } = await recordClip(TEST_MS);
      setHeard(loudest >= LOUD_ENOUGH);
      const url = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      player.current = audio;
      setState("played");
      await audio.play().catch(() => {});
    } catch (problem) {
      setState("idle");
      setError(problem instanceof RecorderError ? problem.message : "Recording failed. Reload the page and try again.");
    } finally {
      clearInterval(listening);
      closeMicrophone();
    }
  }

  const Heading = row ? "h3" : "h2";
  return (
    <section aria-labelledby="mic" className={row ? "border-t border-ink/12 py-4" : "tile bg-interview-soft"}>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <div className="flex-[1_1_16rem]">
          <Heading id="mic" className={row ? "font-bold leading-snug" : "font-display text-[1.3125rem] font-bold leading-tight"}>Microphone check</Heading>
          <p className="mt-0.5 text-[0.9375rem] leading-snug text-soft">Say your name and the job you want. You hear it back after 3 seconds.</p>
        </div>
        <button type="button" className="btn-quiet" onClick={test} disabled={state === "recording"}>
          <Icon name="mic" size={18} />
          {state === "recording" ? "Recording, speak now" : state === "played" ? "Test again" : "Test my microphone"}
        </button>
      </div>
      {state === "recording" && <SoundMeter bars={24} className="mt-4 h-12 text-ess" />}
      <div aria-live="polite">
        {state === "played" && (
          <p className="mt-3">
            <strong>{heard ? "We can hear you well." : "That was very quiet."}</strong>{" "}
            If you heard yourself clearly, you are ready. If not, check your
            volume, move closer to the microphone and test again.
          </p>
        )}
        {error && <p className="mt-3 font-bold">{error}</p>}
      </div>
    </section>
  );
}
