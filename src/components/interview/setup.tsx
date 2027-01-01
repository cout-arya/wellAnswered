"use client";

import { useState, type ReactNode } from "react";
import { beginInterview } from "@/app/interview-actions";
import { INTERVIEW_TYPES, INTERVIEWERS, LENGTHS } from "@/lib/interview/plan";
import { toDay } from "@/lib/review";
import { SubmitButton } from "../account/submit-button";
import { Icon } from "../look/icon";
import { Photo } from "../look/photo";

const TIMES = ["", "once", "twice"];
const HEADING = "pb-3.5 font-display text-[1.75rem] font-extrabold leading-tight";

/** Everything to choose before an interview, with a summary beside it. */
export function InterviewSetup({ disabled, about, left, children }: {
  disabled: boolean;
  /** Where the questions come from. */
  about: ReactNode;
  /** Speaking minutes that are left today, or null without a limit. */
  left: number | null;
  /** Stands below the summary. */
  children: ReactNode;
}) {
  const [who, setWho] = useState(INTERVIEWERS[0]);
  const [type, setType] = useState(INTERVIEW_TYPES[0]);
  const [length, setLength] = useState(LENGTHS[0]);
  const facts: [string, ReactNode][] = [
    ["Interviewer", `${who.name}, ${who.role}`],
    ["Questions", `${length.questions}, ${type.id === "full" ? "a mix of every kind" : `${type.name} questions`}`],
    ["About", about],
    ...(left === null ? [] : [["Time left today", left === 1 ? "1 speaking minute" : `${left} speaking minutes`] satisfies [string, string]]),
  ];

  return (
    <form
      action={(form) => {
        form.set("day", toDay(new Date()));
        return beginInterview(form);
      }}
      className="flex flex-wrap items-start gap-7"
    >
      <div className="grid min-w-0 flex-[2.3_1_min(100%,34rem)] grid-cols-[minmax(0,1fr)] gap-9">
        <fieldset className="min-w-0">
          <legend className="sr-only">Choose your interviewer</legend>
          <div className="grid gap-3.5 sm:grid-cols-3 sm:gap-4">
            {INTERVIEWERS.map((person) => (
              <label key={person.id} className="pick tile-white group flex gap-4 rounded-[1.625rem] p-2.5 sm:flex-col sm:gap-0">
                <input type="radio" name="interviewer" value={person.id} checked={person === who} onChange={() => setWho(person)} />
                <Photo who={person.id} className="aspect-square w-28 self-start rounded-[1.125rem] sm:w-full" />
                <span aria-hidden className="absolute right-5 top-5 hidden size-9.5 place-items-center rounded-xl bg-ink text-white group-has-checked:grid"><Icon name="check" size={22} /></span>
                <span className="min-w-0 pb-1 pt-1.5 sm:px-2.5 sm:pb-2.5 sm:pt-4">
                  <span className="block font-display text-[1.625rem] font-extrabold leading-tight">{person.name}</span>
                  <strong className="block">{person.role}</strong>
                  <span className="mt-1.5 block leading-snug text-soft">{person.hint}</span>
                  <span className="chip mt-3 bg-interview-soft">Follows up {TIMES[person.followUps]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className={HEADING}>What kind of interview?</legend>
          <div className="flex flex-wrap gap-3">
            {INTERVIEW_TYPES.map((option) => (
              <label key={option.id} className="pick flex-[1_1_13rem] rounded-[1.125rem] bg-mist px-5 py-4 leading-snug">
                <input type="radio" name="type" value={option.id} checked={option === type} onChange={() => setType(option)} />
                <span className="block font-display text-[1.1875rem] font-bold">{option.name}</span>
                <span className="mt-0.5 block text-[0.9375rem] text-soft">{option.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className={HEADING}>How long?</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {LENGTHS.map((option) => (
              <label key={option.id} className="pick flex items-center gap-4 rounded-[1.125rem] bg-mist px-5 py-3.5 leading-snug">
                <input type="radio" name="length" value={option.id} checked={option === length} onChange={() => setLength(option)} />
                <span aria-hidden className="font-display text-[2.625rem] font-extrabold leading-none">{option.questions}</span>
                <span><strong>{option.name}</strong><span className="block text-[0.9375rem] text-soft">{option.hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="grid min-w-0 flex-[1_1_19rem] grid-cols-[minmax(0,1fr)] gap-5">
        <section aria-labelledby="summary" className="tile bg-ink text-white">
          <h2 id="summary" className="font-display text-[1.6875rem] font-extrabold leading-tight">Ready when you are</h2>
          <dl className="mb-5.5 mt-4 grid gap-3">
            {facts.map(([name, value]) => (
              <div key={name} className="border-t border-white/18 pt-2.5">
                <dt className="text-[0.9375rem] text-pale">{name}</dt>
                <dd className="font-bold leading-snug">{value}</dd>
              </div>
            ))}
          </dl>
          <fieldset disabled={disabled}>
            <SubmitButton className="btn w-full bg-friend text-ink focus-visible:outline-white" waiting="Your interviewer is coming">
              Start interview <Icon name="arrow" />
            </SubmitButton>
          </fieldset>
          <p className="mt-3.5 text-[0.9375rem] leading-snug text-pale">Your camera stays off. Only your microphone is used.</p>
        </section>
        {children}
      </div>
    </form>
  );
}
