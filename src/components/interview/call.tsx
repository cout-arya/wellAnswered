"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { clock } from "../clock";
import type { LineVoice, Phase } from "../talk/use-spoken-turns";
import { Face } from "./face";
import type { useCamera } from "./use-camera";

/** What the page needs to know about an interviewer. */
export type Caller = { id: string; name: string; role: string };

/** The video call: the interviewer, the learner's own small picture, and the buttons. */
export function Call({ talkId, interviewer, phase, voice, camera, children }: {
  talkId: string;
  interviewer: Caller;
  phase: Phase;
  voice: LineVoice | null;
  camera: ReturnType<typeof useCamera>;
  /** The buttons of the call. */
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-lg bg-ink">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Face talkId={talkId} interviewerId={interviewer.id} name={interviewer.name} phase={phase} voice={voice} />
        <CallTime />
        <p className="absolute bottom-3 left-3 rounded-md bg-ink/80 px-3 py-1 text-white max-sm:max-w-[58%] max-sm:text-sm">
          <strong>{interviewer.name}</strong>, {interviewer.role}
        </p>
        <Myself stream={camera.stream} speaking={phase === "listening"} />
      </div>
      <div className="flex flex-wrap items-center gap-2.5 p-3 sm:p-4">{children}</div>
    </div>
  );
}

function Myself({ stream, speaking }: { stream: MediaStream | null; speaking: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);
  return (
    <div
      className={`absolute bottom-3 right-3 aspect-[4/3] w-[27%] overflow-hidden rounded-md border-3 bg-ink ${speaking ? "border-live" : "border-white"}`}
      data-testid="myself"
    >
      {stream ? (
        // Mirrored, because people know their own face from mirrors.
        <video ref={video} autoPlay muted playsInline aria-label="You" className="size-full -scale-x-100 object-cover" />
      ) : (
        <p className="grid size-full place-items-center font-bold text-white">You</p>
      )}
    </div>
  );
}

function CallTime() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="absolute left-3 top-3 rounded-md bg-ink/80 px-3 py-1 font-bold tabular-nums text-white max-sm:text-sm">
      <span className="sr-only">Time in this call: </span>{clock(seconds)}
    </p>
  );
}

const ICONS = {
  microphone: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6",
  camera: "M4 7h10a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM15 11l6-3v8l-6-3",
  end: "M3 14c0-6 18-6 18 0v2l-5-1v-3c-2-.7-6-.7-8 0v3l-5 1Z",
};
const LOOKS = { main: "bg-live text-ink", plain: "bg-white text-ink", end: "bg-esh text-white" };

export function CallButton({ icon, look, onClick, disabled, children }: {
  icon?: keyof typeof ICONS;
  look: keyof typeof LOOKS;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-13 grow items-center justify-center gap-2 rounded-md px-2 py-2 font-bold sm:px-4 focus-visible:outline-white disabled:opacity-60 ${LOOKS[look]} ${look === "main" ? "max-sm:basis-full sm:text-lg" : ""}`}
    >
      {icon && (
        <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0">
          <path d={ICONS[icon]} />
        </svg>
      )}
      {children}
    </button>
  );
}
