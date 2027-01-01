"use client";

import { useEffect, useRef, useState } from "react";
import { shapeAt, talkingAt, type Mouth } from "@/lib/interview/mouth";
import type { LineVoice, Phase } from "../talk/use-spoken-turns";
import { HEIGHT, makePainter, WIDTH, type Look } from "./face-painter";

/** The mouth is a little ahead of the sound, as in real speech. */
const AHEAD_MS = 45;

const DOING: Record<Phase, Look["doing"]> = { partner: "talking", listening: "listening", sending: "thinking", ready: "waiting" };

/** The interviewer's face. It speaks with the voice, listens and thinks. */
export function Face({ talkId, interviewerId, name, phase, voice }: {
  talkId: string;
  interviewerId: string;
  name: string;
  phase: Phase;
  voice: LineVoice | null;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef<{ phase: Phase; voice: LineVoice | null; mouth: Mouth | null }>({ phase, voice, mouth: null });
  const [moving, setMoving] = useState(false);
  const folder = `/interviewers/${interviewerId}`;

  useEffect(() => {
    now.current.phase = phase;
  }, [phase]);

  // Asked for only when the sound begins, because it is made together with it.
  useEffect(() => {
    now.current = { ...now.current, voice, mouth: null };
    if (!voice) return;
    const { audio, turnId } = voice;
    const stop = new AbortController();
    const ask = async () => {
      try {
        const response = await fetch(`/api/talk/${talkId}/mouth/${turnId}`, { signal: stop.signal });
        if (response.ok) now.current.mouth = (await response.json()) as Mouth;
      } catch {
        // The mouth then moves without following each sound.
      }
    };
    if (audio.currentTime > 0) void ask();
    else audio.addEventListener("playing", ask, { once: true, signal: stop.signal });
    return () => stop.abort();
  }, [voice, talkId]);

  useEffect(() => {
    let frame = 0;
    let gone = false;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    makePainter(canvas.current!, folder, calm).then(
      (paint) => {
        if (gone) return;
        const draw = (time: number) => {
          const { phase, voice, mouth } = now.current;
          const audio = voice?.audio;
          const heard = audio && !audio.paused && !audio.ended && audio.currentTime > 0;
          const ms = heard ? audio.currentTime * 1000 + AHEAD_MS : 0;
          paint(time, { mouth: !heard ? "closed" : mouth ? shapeAt(mouth, ms) : talkingAt(ms), doing: DOING[phase] });
          frame = requestAnimationFrame(draw);
        };
        draw(performance.now());
        setMoving(true);
      },
      // The still picture stays, and the interview goes on.
      () => {},
    );
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
    };
  }, [folder]);

  return (
    <div className="absolute inset-0 scale-[1.02]">
      {/* A small ready picture. The image service of Next.js would only add a wait. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${folder}/closed.webp`} alt={`${name}, an AI interviewer`} width={WIDTH} height={HEIGHT} className="absolute inset-0 size-full object-cover object-[50%_22%]" />
      <canvas ref={canvas} aria-hidden data-testid="face" data-moving={moving} className="absolute inset-0 size-full object-cover object-[50%_22%]" />
    </div>
  );
}
