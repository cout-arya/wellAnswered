"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { submitDetails, type FormState } from "@/app/profile-actions";
import { describe } from "../form";
import { FillerWords } from "./filler-words";

/** A white card for one text. `field` is the id of the field that its title names. */
const Part = ({ title, field, hint, error, children }: { title: string; field?: string; hint: string; error?: string; children: ReactNode }) => (
  <section className="tile tile-white">
    <h2 className="font-display text-[1.75rem] font-extrabold leading-tight">{field ? <label htmlFor={field}>{title}</label> : title}</h2>
    <p id={field && `${field}-hint`} className="mb-4 mt-1 max-w-[62ch]">{hint}</p>
    {children}
    {error && <p id={field && `${field}-error`} className="mt-2 font-bold text-esh">{error}</p>}
  </section>
);

export function DetailsForm({ saved, geminiConnected }: { saved: Record<string, string>; geminiConnected: boolean }) {
  const [state, send] = useActionState<FormState, FormData>(submitDetails, {});
  const values = state.values ?? saved;
  const errors = state.fields ?? {};
  const text = (name: "resumeText" | "jobDescription", rows: number, maxLength: number) => (
    <textarea {...describe(name, true, errors[name])} key={values[name]} defaultValue={values[name]} rows={rows} maxLength={maxLength} className="field" />
  );

  return (
    <form action={send} className="grid gap-5.5">
      <Part
        title="Resume"
        field="resumeText"
        hint="Paste the text. The app looks for your name, email, phone, links and address, and removes them before saving."
        error={errors.resumeText}
      >
        {text("resumeText", 11, 15000)}
        <p className="mt-2.5 text-[0.9375rem] text-soft">Use “Save only” first if you want to check what was removed.</p>
      </Part>
      <Part
        title="The job post"
        field="jobDescription"
        hint="Optional. Paste one for a job you want, without names and phone numbers."
        error={errors.jobDescription}
      >
        {text("jobDescription", 6, 10000)}
      </Part>
      <Part title="Words I say too often" hint="The app counts them whenever you speak." error={errors.fillerWords}>
        <FillerWords key={values.fillerWords} saved={values.fillerWords} error={errors.fillerWords} />
      </Part>
      {!geminiConnected && (
        <p className="rounded-lg bg-sun px-5.5 py-4">
          <strong>Gemini is not connected yet.</strong> You can save your profile.
          To create questions, add <code>GEMINI_API_KEY</code> to{" "}
          <code>.env.local</code> and restart the app.
        </p>
      )}
      <Buttons geminiConnected={geminiConnected} state={state} />
    </form>
  );
}

function Buttons({ geminiConnected, state }: { geminiConnected: boolean; state: FormState }) {
  const { pending, data } = useFormStatus();
  const creating = pending && data?.get("then") === "questions";
  return (
    <div>
      <div aria-live="polite" className="max-w-[65ch]">
        {creating && <p className="mb-4 rounded-2xl bg-sun px-4.5 py-3.5">Writing your questions. This can take up to a minute.</p>}
        {!pending && state.message && <p className="mb-4 rounded-2xl bg-sun px-4.5 py-3.5">{state.message}</p>}
        {!pending && state.error && <p className="mb-4 font-bold text-esh">{state.error}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button name="then" value="questions" disabled={pending || !geminiConnected} className="btn min-h-15 bg-ink px-7">
          {creating ? "Creating questions" : "Save and create questions"}
        </button>
        <button name="then" value="save" disabled={pending} className="btn-quiet min-h-15 px-6">
          {pending && !creating ? "Saving" : "Save only"}
        </button>
      </div>
    </div>
  );
}
