"use client";

import { useActionState, useState } from "react";
import { submitGoal, type FormState } from "@/app/profile-actions";
import { SubmitButton } from "../account/submit-button";
import { describe, Field } from "../form";
import { Icon } from "../look/icon";
import { Segments } from "../segments";
import { MicCheck } from "./mic-check";

const ROLES = ["Software developer", "Front-end developer", "Full-stack developer", "AI engineer"];
const MINUTES = ["10", "20", "30"].map((id) => ({ id, name: `${id} minutes` }));

/** The job, the date and the time for each day. `first` is the learner's first visit. */
export function GoalForm({ goal, first = false }: { goal: Record<string, string> | null; first?: boolean }) {
  const [state, send] = useActionState<FormState, FormData>(submitGoal, {});
  const errors = state.fields ?? {};
  const [role, setRole] = useState(goal?.targetRole ?? "");
  const [date, setDate] = useState(goal?.interviewDate ?? "");
  const [noDate, setNoDate] = useState(goal !== null && !goal.interviewDate);

  return (
    <form action={send} className="grid gap-6.5">
      {first && <input type="hidden" name="first" value="yes" />}
      <Field id="targetRole" label="Which job do you want?" error={errors.targetRole}>
        <input
          {...describe("targetRole", false, errors.targetRole)}
          value={role}
          onChange={(e) => setRole(e.target.value)}
          autoComplete="off"
          maxLength={80}
          required
          className="field"
        />
        <div className="mt-2.5 flex flex-wrap gap-2">
          {ROLES.filter((name) => name !== role).slice(0, 3).map((name) => (
            <button key={name} type="button" onClick={() => setRole(name)} className="press min-h-11 rounded-md bg-interview-soft px-4 text-[0.9375rem] font-bold">
              {name}
            </button>
          ))}
        </div>
      </Field>

      <Field id="interviewDate" label="When is your next interview?" error={errors.interviewDate}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <input
            {...describe("interviewDate", false, errors.interviewDate)}
            type="date"
            value={noDate ? "" : date}
            onChange={(e) => setDate(e.target.value)}
            disabled={noDate}
            className="field w-auto disabled:opacity-50"
          />
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
            <input type="checkbox" checked={noDate} onChange={(e) => setNoDate(e.target.checked)} className="size-5.5 accent-ess" />
            No date yet
          </label>
        </div>
      </Field>

      <div>
        <Segments name="dailyMinutes" legend="How long can you practise each day?" options={MINUTES} chosen={goal?.dailyMinutes ?? "20"} />
        {errors.dailyMinutes && <p className="mt-2 font-bold text-esh">{errors.dailyMinutes}</p>}
      </div>

      {first && <MicCheck />}

      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton className={`btn bg-ink ${first ? "min-h-15 px-8 text-[1.1875rem]" : ""}`} waiting="Saving">
          {first ? <>Make my plan <Icon name="arrow" /></> : "Save my goal"}
        </SubmitButton>
        <p aria-live="polite" className="font-bold">{state.message}</p>
      </div>
    </form>
  );
}
