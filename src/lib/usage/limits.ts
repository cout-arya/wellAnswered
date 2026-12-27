import { dayIn } from "@/lib/quests/days";
import type { Day } from "@/lib/review";

export type Limits = { minutes: number; requests: number };
export type Use = { speechMs: number; requests: number };

/** Used until the owner sets others. */
export const DEFAULT_LIMITS: Limits = { minutes: 20, requests: 300 };

/** What some work is, which decides what can stop it. */
export type Work =
  /** Sends a recording. */
  | "speaking"
  /** Asks an AI model or voice for something. */
  | "asking"
  /** Finishes what was already begun, such as a report. Counted, never stopped. */
  | "finishing";

/**
 * The day that limits are counted by. It is the same for everyone, because the
 * browser says which time zone it is in, and that can be changed to get a new day.
 */
export const usageDay = (now = new Date()): Day => dayIn("Asia/Kolkata", now);

const RESTART = "You get new ones at midnight, India time.";

/** Why this work has to wait until tomorrow, or `null` when it can go on. */
export function whyStopped(work: Work, use: Use, limits: Limits): string | null {
  if (work === "finishing") return null;
  if (work === "speaking" && use.speechMs >= limits.minutes * 60_000) {
    return `You have used your ${limits.minutes} speaking minutes for today. ${RESTART}`;
  }
  return use.requests >= limits.requests ? `You have used your ${limits.requests} requests for today. ${RESTART}` : null;
}

/** The outside services, with what their free plans allow. */
export type Service = {
  id: string;
  name: string;
  unit: "requests" | "characters" | "minutes";
  per: "day" | "month" | "ever";
  /** `null` when the free amount is not known. */
  free: number | null;
  /** Where the service counts its days. */
  zone: string;
};

const GOOGLE = "America/Los_Angeles";
/** Deepgram gives $200 once, and a minute costs $0.0043. */
const DEEPGRAM_MINUTES = 46_500;

export const SERVICES: Service[] = [
  { id: "azure-voice", name: "Azure voices", unit: "characters", per: "month", free: 500_000, zone: "UTC" },
  { id: "azure-check", name: "Azure pronunciation check", unit: "minutes", per: "month", free: 300, zone: "UTC" },
  { id: "deepgram", name: "Deepgram transcripts", unit: "minutes", per: "ever", free: DEEPGRAM_MINUTES, zone: "UTC" },
  { id: "gemini-3.6-flash", name: "Gemini 3.6 Flash", unit: "requests", per: "day", free: 20, zone: GOOGLE },
  { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", unit: "requests", per: "day", free: 20, zone: GOOGLE },
  { id: "gemini-3.7-flash", name: "Gemini 3.7 Flash", unit: "requests", per: "day", free: 20, zone: GOOGLE },
  { id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", unit: "requests", per: "day", free: null, zone: GOOGLE },
  { id: "gemini-3.1-flash-lite", name: "Gemini 3.1 Flash-Lite", unit: "requests", per: "day", free: null, zone: GOOGLE },
];

export const serviceDay = (id: string, now = new Date()): Day =>
  dayIn(SERVICES.find((s) => s.id === id)?.zone ?? "UTC", now);

/** The amount in the unit people read. Minutes are stored as milliseconds. */
export const inUnits = (service: Service, amount: number) =>
  service.unit === "minutes" ? Math.round(amount / 6000) / 10 : amount;
