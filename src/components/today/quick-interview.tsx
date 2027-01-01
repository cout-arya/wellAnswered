"use client";

import type { ReactNode } from "react";
import { beginInterview } from "@/app/interview-actions";
import { toDay } from "@/lib/review";
import { SubmitButton } from "../account/submit-button";

/** Starts a full interview at once, without choosing anything first. */
export const QuickInterview = ({ interviewer, length, className, children }: { interviewer: string; length: string; className: string; children: ReactNode }) => (
  <form
    action={(form) => {
      form.set("day", toDay(new Date()));
      return beginInterview(form);
    }}
  >
    <input type="hidden" name="interviewer" value={interviewer} />
    <input type="hidden" name="type" value="full" />
    <input type="hidden" name="length" value={length} />
    <SubmitButton className={className} waiting="They are coming">{children}</SubmitButton>
  </form>
);
