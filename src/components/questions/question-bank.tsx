"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { deleteQuestion, submitQuestion, type FormState } from "@/app/profile-actions";
import { ANSWER_FRAMES, QUESTION_TYPES, SOURCE_NAMES, TYPE_NAMES, type Question, type QuestionType } from "@/lib/questions";
import { SubmitButton } from "../account/submit-button";
import { describe, Field } from "../form";
import { PractiseButton } from "../interview/practise-button";
import { Icon } from "../look/icon";

const TONES: Record<QuestionType, string> = { hr: "bg-interview-soft", behavioural: "bg-friend-soft", project: "bg-sun", technical: "bg-[#e9edf8]" };

/** Enough to choose from. The others follow when they are asked for. */
const FIRST = 12;

export function QuestionBank({ questions, practised, disabled }: {
  questions: Question[];
  /** The questions that were used in three rounds before. */
  practised: string[];
  /** The daily limit is reached. */
  disabled: boolean;
}) {
  const [type, setType] = useState<QuestionType | "all">("all");
  const [all, setAll] = useState(false);
  const [deleting, start] = useTransition();
  const fits = questions.filter((q) => type === "all" || q.type === type);
  const shown = all ? fits : fits.slice(0, FIRST);

  return (
    <section aria-label="Questions" className="min-w-0 flex-[2.1_1_min(100%,32rem)]">
      <div role="group" aria-label="Question type" className="flex flex-wrap gap-2">
        {(["all", ...QUESTION_TYPES] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={type === option}
            onClick={() => setType(option)}
            className={`press min-h-11.5 rounded-[0.875rem] px-4.5 font-bold ${type === option ? "bg-ink text-white" : "bg-[#e9edf8]"}`}
          >
            {option === "all" ? "All" : TYPE_NAMES[option]}
          </button>
        ))}
      </div>

      {type !== "all" && (
        <p className="mt-4 rounded-2xl bg-sun px-4.5 py-3.5">
          <strong>A simple order to follow:</strong> {ANSWER_FRAMES[type].join(", then ").toLowerCase()}.
        </p>
      )}

      <p role="status" className="mt-4 text-[0.9375rem] text-soft">{fits.length} questions</p>
      <ul className="mt-2">
        {shown.map((question) => (
          <li key={question.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-3 border-t border-line py-4.5">
            <div className="min-w-0 flex-[1_1_18rem]">
              <h2 className="font-display text-xl font-bold leading-snug">{question.text}</h2>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.9375rem]">
                <span className={`rounded-[0.5625rem] px-2.5 py-0.5 font-bold ${TONES[question.type]}`}>{TYPE_NAMES[question.type]}</span>
                <span className="text-soft">{SOURCE_NAMES[question.source]}</span>
                {practised.includes(question.text) && <span className="flex items-center gap-1 font-bold text-ess"><Icon name="check" size={16} />Practised</span>}
              </p>
            </div>
            <PractiseButton question={question.id} label={question.text} disabled={disabled} />
            {question.source === "starter" ? (
              <span aria-hidden className="w-11.5 max-sm:hidden" />
            ) : (
              <button
                type="button"
                disabled={deleting}
                aria-label={`Delete: ${question.text}`}
                onClick={() => start(() => deleteQuestion(question.id))}
                className="press grid size-11.5 place-items-center rounded-[0.875rem] bg-white text-soft disabled:opacity-60"
              >
                <Icon name="trash" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {shown.length < fits.length && (
        <button type="button" className="btn-quiet mt-3 min-h-13" onClick={() => setAll(true)}>Show {fits.length - shown.length} more</button>
      )}
    </section>
  );
}

export function AddQuestion() {
  const [state, send] = useActionState<FormState, FormData>(submitQuestion, {});
  const errors = state.fields ?? {};
  return (
    <section aria-labelledby="add" className="tile bg-interview-soft">
      <h2 id="add" className="font-display text-2xl font-bold leading-tight">Add your own question</h2>
      <form action={send} className="mt-4 grid gap-4">
        <Field id="text" label="Question" error={errors.text}>
          <textarea
            {...describe("text", false, errors.text)}
            key={state.values?.text ?? state.message}
            defaultValue={state.values?.text}
            placeholder="One you were asked in a real interview"
            maxLength={300}
            rows={3}
            autoComplete="off"
            required
            className="field"
          />
        </Field>
        <Field id="type" label="Type" error={errors.type}>
          <select {...describe("type", false, errors.type)} defaultValue={state.values?.type ?? "hr"} className="field">
            {QUESTION_TYPES.map((type) => <option key={type} value={type}>{TYPE_NAMES[type]}</option>)}
          </select>
        </Field>
        <div>
          <SubmitButton className="btn w-full bg-ink" waiting="Adding"><Icon name="plus" />Add question</SubmitButton>
          <p aria-live="polite" className="mt-3 empty:hidden">
            {state.message}
            {state.error && <strong>{state.error}</strong>}
          </p>
        </div>
      </form>
    </section>
  );
}

/** Where the questions come from, and how to get new ones. */
export const NewJob = ({ personal }: { personal: boolean }) => (
  <section aria-labelledby="job" className="tile bg-friend">
    <h2 id="job" className="font-display text-2xl font-bold leading-tight">{personal ? "A new job in mind?" : "Questions about your own work"}</h2>
    <p className="mb-4 mt-1.5">
      {personal ? "Paste the new job post in your profile, and get new questions for it." : "Add your resume and the job you want. The app then writes questions that fit them."}
    </p>
    <Link href="/profile" className="btn-quiet bg-ink text-white shadow-none">{personal ? "Open my profile" : "Add my resume"}</Link>
  </section>
);
