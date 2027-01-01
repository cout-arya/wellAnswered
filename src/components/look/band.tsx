import type { ReactNode } from "react";

export type Tone = "friend" | "interview" | "warm" | "tint" | "sun" | "mist" | "dark" | "white";

const TONES: Record<Tone, string> = {
  friend: "bg-friend",
  interview: "bg-interview",
  warm: "bg-friend-soft",
  tint: "bg-interview-soft",
  sun: "bg-sun",
  mist: "bg-mist",
  dark: "bg-ink text-white",
  white: "",
};

/** A part of a page whose colour reaches both edges of the screen. */
export const Band = ({ tone = "white", className = "py-12", id, children }: { tone?: Tone; className?: string; id?: string; children: ReactNode }) => (
  <div id={id} className={TONES[tone]}>
    <div className={`wrap ${className}`}>{children}</div>
  </div>
);

/** The top of a page: what it is for, the links of its section, and something beside them. */
export const PageHead = ({ title, tone, nav, aside, children }: { title: string; tone: Tone; nav?: ReactNode; aside?: ReactNode; children?: ReactNode }) => (
  <Band tone={tone} className="flex flex-wrap items-center gap-x-14 gap-y-7 py-9 sm:py-10">
    <div className="min-w-0 flex-[1.3_1_24rem]">
      <h1 className="max-w-[18ch] font-display text-[clamp(2.375rem,5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">{title}</h1>
      {children && <div className="mt-3 max-w-[54ch] text-[1.1875rem] leading-normal">{children}</div>}
      {nav}
    </div>
    {aside}
  </Band>
);
