"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "../look/icon";
import { check } from "../request";
import { soundsChecked } from "./sound-checks";

/** Longest wait for the last pronunciation checks. */
const SOUNDS_LIMIT_MS = 60_000;

type Step = "report" | "sounds" | "lesson";
/** The free AI service can be busy, so a long wait is explained. */
const SLOW_MS = 25_000;
const STEPS: { id: Step; name: string }[] = [
  { id: "report", name: "Your sentences" },
  { id: "sounds", name: "Your sounds" },
  { id: "lesson", name: "A lesson for you" },
];
const MESSAGES: Record<Step, string> = {
  report: "Reading every sentence you said.",
  sounds: "Listening to how you said each word.",
  lesson: "Your mentor is getting ready to explain your report.",
};

/**
 * Makes the parts of a report that are still missing, and refreshes the page as
 * each one is ready. Opening the page again carries on from where it stopped.
 */
export function ReportMaker({
  id,
  kind,
  hasReport,
  hasLesson,
}: {
  id: string;
  kind: "talk" | "interview";
  hasReport: boolean;
  hasLesson: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const working = useRef(false);

  const make = useCallback(async () => {
    if (working.current) return;
    working.current = true;
    setError(null);
    setSlow(false);
    const slowTimer = setTimeout(() => setSlow(true), SLOW_MS);
    const post = (part: "report" | "lesson") => check(fetch(`/api/talk/${id}/${part}`, { method: "POST" }));
    try {
      if (!hasReport) {
        setStep("report");
        await post("report");
        router.refresh();
      }
      setStep("sounds");
      await soundsChecked(id, SOUNDS_LIMIT_MS);
      setStep("lesson");
      await post("lesson");
      router.refresh();
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      clearTimeout(slowTimer);
      setStep(null);
      working.current = false;
    }
  }, [hasReport, id, router]);

  useEffect(() => {
    if (hasLesson || error) return;
    // Waits a moment, because React runs effects twice during development.
    const timer = setTimeout(() => void make());
    return () => clearTimeout(timer);
  }, [error, hasLesson, make]);

  if (hasLesson && !step) return <p role="status" className="sr-only">Your report is ready.</p>;
  const now = step ?? (hasReport ? "sounds" : "report");
  const place = STEPS.findIndex((s) => s.id === now);
  return (
    <section aria-label="Making your report" className="tile bg-ink text-white">
      {error ? (
        <>
          <p role="alert"><strong className="block font-display text-2xl leading-tight">Part of your report is not ready.</strong> <span className="mt-2 block">{error}</span></p>
          <button type="button" className="btn-quiet mt-4 text-ink" onClick={() => void make()}><Icon name="again" size={18} />Try again</button>
        </>
      ) : (
        <>
          <p role="status">
            <strong className="block font-display text-2xl leading-tight">{MESSAGES[now]}</strong>
            <span className="mt-2 block text-pale">
              {slow
                ? "The free AI service is busy, so this can take a minute or two. You can leave and come back later."
                : now === "report" && `This takes about ${kind === "interview" ? 20 : 10} seconds.`}
            </span>
          </p>
          <ol className="mt-5 grid gap-2.5">
            {STEPS.map(({ id: name, name: label }, i) => (
              <li key={name} className={`flex items-center gap-3 font-bold ${i > place ? "text-pale" : ""}`}>
                <span aria-hidden className={`grid size-7 place-items-center rounded-full ${i < place ? "bg-live text-ink" : i === place ? "waiting bg-friend" : "bg-white/15"}`}>
                  {i < place && <Icon name="check" size={16} />}
                </span>
                {label}{i < place && <span className="sr-only">, done</span>}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
