"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/profile-actions";
import { submitLimits } from "@/app/usage-actions";
import type { Limits } from "@/lib/usage/limits";
import { SubmitButton } from "../account/submit-button";
import { describe, Field } from "../form";

export function LimitsForm({ limits }: { limits: Limits }) {
  const [state, action] = useActionState<FormState, FormData>(submitLimits, {});
  const field = (name: keyof Limits, label: string, hint: string) => (
    <Field id={name} label={label} hint={hint} error={state.fields?.[name]}>
      <input
        {...describe(name, true, state.fields?.[name])}
        type="number"
        inputMode="numeric"
        required
        defaultValue={state.values?.[name] ?? limits[name]}
        className="field max-w-36"
      />
    </Field>
  );
  return (
    // A new key shows the saved numbers after a change.
    <form key={`${limits.minutes} ${limits.requests}`} action={action} className="mt-5 grid gap-6 sm:max-w-2xl sm:grid-cols-2">
      {field("minutes", "Speaking minutes a day", "Time in recordings. 1 to 600.")}
      {field("requests", "Requests a day", "Replies, voices and checks. 10 to 5,000.")}
      <div className="sm:col-span-2">
        <SubmitButton className="btn bg-ink" waiting="Saving">Save the limits</SubmitButton>
        {state.message && <p role="status" className="mt-3 font-bold">{state.message}</p>}
        {state.error && <p role="alert" className="mt-3 font-bold">{state.error}</p>}
      </div>
    </form>
  );
}
