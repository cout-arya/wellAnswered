"use client";

import { useEffect, useState, type ReactNode } from "react";
import { clock } from "../clock";
import { Icon, type IconName } from "../look/icon";
import type { LineVoice, Phase } from "../talk/use-spoken-turns";
import { Face } from "./face";

/** What the page needs to know about an interviewer. */
export type Caller = { id: string; name: string; role: string };

const DOING: Record<Phase, string> = { partner: "Speaking", listening: "Listening", sending: "Thinking", ready: "Waiting" };
const LABEL = "absolute rounded-xl px-3.5 py-1.5 leading-snug max-sm:text-[0.9375rem]";

/** The video call: the interviewer and the buttons. */
export function Call({ talkId, interviewer, phase, voice, children }: {
  talkId: string;
  interviewer: Caller;
  phase: Phase;
  voice: LineVoice | null;
  /** The buttons of the call. */
  children: ReactNode;
}) {
  return (
    <section
      aria-label="Your interviewer"
      className="flex min-w-0 flex-col overflow-hidden rounded-[1.875rem] bg-ink lg:sticky lg:top-4 lg:h-[calc(100svh-6.25rem)] lg:max-h-[56rem] lg:min-h-112"
    >
      <div className="relative overflow-hidden max-lg:aspect-5/4 max-lg:max-h-[60svh] lg:flex-1">
        <Face talkId={talkId} interviewerId={interviewer.id} name={interviewer.name} phase={phase} voice={voice} />
        <CallTime />
        <p className={`${LABEL} bottom-4 left-4 bg-ink text-white`}><strong>{interviewer.name}</strong>, {interviewer.role}</p>
        <p aria-hidden className={`${LABEL} bottom-4 right-4 bg-white font-bold`}>{DOING[phase]}</p>
      </div>
      <div className="flex flex-wrap gap-2.5 p-3.5 sm:gap-3 sm:p-4.5">{children}</div>
    </section>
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
    <p className={`${LABEL} left-4 top-4 bg-ink font-bold tabular-nums text-white`}>
      <span className="sr-only">Time in this call: </span>{clock(seconds)}
    </p>
  );
}

const LOOKS = {
  main: "basis-full bg-friend text-[1.1875rem] text-ink sm:flex-[2_1_12rem]",
  plain: "flex-1 bg-white/14 text-white max-sm:flex-col max-sm:gap-0.5 max-sm:text-[0.9375rem] sm:basis-32",
  end: "flex-1 bg-esh text-white max-sm:flex-col max-sm:gap-0.5 max-sm:text-[0.9375rem] sm:basis-32",
};

/** A button of the call. `label` is for screen readers, when the word on it is very short. */
export const CallButton = ({ icon, look, label, pressed, onClick, disabled, children }: {
  icon?: IconName;
  look: keyof typeof LOOKS;
  label?: string;
  /** Set for a button that is on or off. */
  pressed?: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-label={label}
    aria-pressed={pressed}
    onClick={onClick}
    disabled={disabled}
    className={`press flex min-h-14 items-center justify-center gap-2 whitespace-nowrap rounded-[0.9375rem] px-3 font-bold focus-visible:outline-white disabled:opacity-50 aria-pressed:bg-white aria-pressed:text-ink sm:min-h-15 ${LOOKS[look]}`}
  >
    {icon && <Icon name={icon} size={look === "main" ? 22 : 20} />}
    {children}
  </button>
);
