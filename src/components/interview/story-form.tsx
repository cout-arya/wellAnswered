"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitStory } from "@/app/interview-actions";
import type { FormState } from "@/app/profile-actions";
import type { ShapedStory } from "@/lib/ai/shape-story";
import type { Story } from "@/lib/interview/stories";
import type { Theme } from "@/lib/interview/themes";
import { showLength } from "@/lib/talk/show";
import { TURN_MS } from "@/lib/talk/topics";
import { SubmitButton } from "../account/submit-button";
import { describe, Field } from "../form";
import { Band } from "../look/band";
import { RecordButtons } from "../record-buttons";
import { check } from "../request";
import { useTimedAnswer } from "../use-timed-answer";

type Parts = Pick<Story, "title" | "situation" | "action" | "result">;
const EMPTY: Parts = { title: "", situation: "", action: "", result: "" };

const FIELDS = [
  { id: "situation", label: "Situation", hint: "Where were you, and what was the problem?", rows: 3 },
  { id: "action", label: "Action", hint: "What did you do yourself? Begin with “I”.", rows: 5 },
  { id: "result", label: "Result", hint: "What changed? A number helps, if you have one.", rows: 3 },
] as const;

/** Tell a story aloud and the app puts it in order. Everything can be changed by hand. */
export function StoryForm({ theme, story }: { theme: Theme; story: Story | null }) {
  const [parts, setParts] = useState<Parts>(story ?? EMPTY);
  const [missing, setMissing] = useState<string | null>(null);
  const [state, send] = useActionState<FormState, FormData>(submitStory, {});
  const errors = state.fields ?? {};
  const started = Object.values({ ...parts, id: "" }).some(Boolean);
  const [open, setOpen] = useState(Boolean(story));
  const answer = useTimedAnswer({
    limitMs: TURN_MS,
    send: async (speech) => {
      const response = await check(
        fetch(`/api/stories?theme=${theme.id}`, {
          method: "POST",
          headers: { "content-type": "application/octet-stream" },
          body: speech,
        }),
      );
      const { missing: question, ...shaped } = (await response.json()) as ShapedStory;
      setParts(shaped);
      setMissing(question);
      setOpen(true);
    },
  });
  const set = (id: keyof Parts) => (event: { target: { value: string } }) => setParts({ ...parts, [id]: event.target.value });
  const told = missing !== null;

  return (
    <>
      <Band tone="interview" className="pb-10 pt-6">
        <Link href="/stories" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">My stories</Link>
        <h1 className="mt-1 font-display text-[clamp(2.25rem,4.8vw,3.75rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">{theme.name}</h1>
        <p className="mt-2.5 text-[1.1875rem]">&ldquo;{theme.question}&rdquo;</p>
      </Band>

      <div className="wrap flex flex-wrap items-start gap-x-14 gap-y-9 pb-16 pt-10 sm:pt-11">
        <div className="grid min-w-0 flex-[1_1_min(100%,20rem)] gap-4.5">
          <section aria-label="Tell your story" className="tile bg-ink text-white">
            <div role="status">
              <h2 className="font-display text-[1.6875rem] font-bold leading-tight">{told ? "Your story is in order" : story ? "Tell it again" : "Tell it aloud"}</h2>
              <p className="mb-5 mt-2 text-pale">
                {told
                  ? `${answer.seconds > 0 ? `You told it in ${showLength(answer.seconds * 1000)}. ` : ""}Check that every part is true, then save it.`
                  : story
                    ? "A new telling replaces the text here. You can also change the text yourself."
                    : "Use your own words, for up to 2 minutes. Mistakes are fine."}
              </p>
            </div>
            <RecordButtons answer={answer} start={started ? "Tell it again" : "Tell my story"} sending="Putting your story in order." dark />
            {!open && answer.phase === "ready" && (
              <button type="button" className="mt-3.5 min-h-11 font-bold underline underline-offset-4 focus-visible:outline-white" onClick={() => setOpen(true)}>I&rsquo;d rather type it</button>
            )}
          </section>
          <section aria-labelledby="tip" className="tile bg-sun">
            <h2 id="tip" className="font-bold">{missing ? "One thing to add" : "A tip"}</h2>
            <p className="mt-1 font-display text-[1.4375rem] font-bold leading-tight">{missing || theme.hint}</p>
          </section>
        </div>

        {open ? (
          <form action={send} className="grid min-w-0 flex-[2_1_min(100%,32rem)] gap-6.5">
            <input type="hidden" name="theme" value={theme.id} />
            {story && <input type="hidden" name="id" value={story.id} />}
            <Field id="title" label="Name of the story" hint="Short, so that you remember it." error={errors.title}>
              <input {...describe("title", true, errors.title)} value={parts.title} onChange={set("title")} maxLength={100} autoComplete="off" className="field" />
            </Field>
            {FIELDS.map(({ id, label, hint, rows }) => (
              <Field key={id} id={id} label={label} hint={hint} error={errors[id]}>
                <textarea {...describe(id, true, errors[id])} value={parts[id]} onChange={set(id)} rows={rows} className="field" />
              </Field>
            ))}
            <div>
              <div className="flex flex-wrap gap-3">
                <SubmitButton className="btn min-h-14.5 bg-ink" waiting="Saving">Save my story</SubmitButton>
                <Link href="/stories" className="btn-quiet min-h-14.5 px-6">Cancel</Link>
              </div>
              {state.error && <p role="alert" className="mt-4 rounded-md bg-sun px-4 py-3 font-bold">{state.error}</p>}
            </div>
          </form>
        ) : (
          <section aria-labelledby="parts" className="min-w-0 flex-[2_1_min(100%,32rem)]">
            <h2 id="parts" className="title">A good story has three parts</h2>
            <p className="mt-1.5 text-[1.1875rem]">You don&rsquo;t have to remember them. The app puts your words in this order.</p>
            <ol className="mt-5 grid gap-3">
              {FIELDS.map(({ id, label, hint }, i) => (
                <li key={id} className="flex items-center gap-5 rounded-[1.375rem] bg-interview-soft px-6 py-5">
                  <span aria-hidden className="font-display text-[2.625rem] font-extrabold leading-none">{i + 1}</span>
                  <span className="leading-snug"><strong className="block font-display text-[1.375rem] font-bold">{label}</strong>{hint}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </>
  );
}
