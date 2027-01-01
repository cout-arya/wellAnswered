"use client";

import { useEffect, useRef } from "react";
import { loudness } from "../recorder";

const EVERY_MS = 70;
const QUIET = 0.1;

/** Bars that follow the learner's voice, so that they can see that they are heard. */
export function SoundMeter({ bars = 30, className = "h-13 text-[#e2653f]" }: { bars?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const all = [...box.current!.children] as HTMLElement[];
    const levels: number[] = all.map(() => QUIET);
    // Changed by hand, because drawing the page again for every sound would be slow.
    const timer = setInterval(() => {
      levels.shift();
      levels.push(Math.max(QUIET, loudness()));
      all.forEach((bar, i) => (bar.style.transform = `scaleY(${levels[i]})`));
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, []);
  return (
    <div ref={box} aria-hidden className={`flex items-center gap-1 ${className}`}>
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} className="h-full max-w-2 flex-1 rounded-full bg-current" style={{ transform: `scaleY(${QUIET})` }} />
      ))}
    </div>
  );
}
