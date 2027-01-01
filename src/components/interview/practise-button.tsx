"use client";

import { beginRounds } from "@/app/interview-actions";
import { toDay } from "@/lib/review";
import { SubmitButton } from "../account/submit-button";
import { Icon } from "../look/icon";

/** Starts three rounds of one question or story. `label` tells screen readers which one. */
export const PractiseButton = ({ question, story, label, look = "quiet", disabled, children = "Practise" }: {
  question?: string;
  story?: string;
  label: string;
  look?: "quiet" | "dark" | "main";
  disabled?: boolean;
  children?: string;
}) => (
  <form
    action={(form) => {
      form.set("day", toDay(new Date()));
      return beginRounds(form);
    }}
  >
    {question && <input type="hidden" name="question" value={question} />}
    {story && <input type="hidden" name="story" value={story} />}
    <fieldset disabled={disabled}>
      <SubmitButton className={look === "main" ? "btn bg-ink" : look === "dark" ? "btn-quiet bg-ink text-white shadow-none" : "btn-quiet"} waiting="Opening">
        {look === "main" && <Icon name="mic" />}
        <span>{children} <span className="sr-only">{label}</span></span>
      </SubmitButton>
    </fieldset>
  </form>
);
