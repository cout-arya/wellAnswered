"use client";

import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { beginTalk } from "@/app/talk-actions";
import { toDay } from "@/lib/review";
import { PARTNERS, TOPICS } from "@/lib/talk/topics";
import { Icon } from "../look/icon";
import { TopicSign } from "../look/topic-sign";

const VOICES: Record<string, string> = { anu: "A woman’s voice", dev: "A man’s voice" };

export type Friends = Record<string, { portrait: ReactNode; scene: ReactNode }>;

/** Who to talk to, and about what. Every choice of a topic starts the talk. */
export function TopicPicker({ friends, openers, first, note, disabled, notice }: {
  /** The drawings of each friend. */
  friends: Friends;
  /** The first question about each topic. */
  openers: Record<string, string>;
  /** The friend who is chosen at first. */
  first: string;
  /** What is good to know before a talk. */
  note: string;
  disabled: boolean;
  /** Why nothing can be started now. */
  notice?: ReactNode;
}) {
  const [who, setWho] = useState(first);
  const friend = PARTNERS.find((p) => p.id === who) ?? PARTNERS[0];
  const [day, ...others] = TOPICS;
  return (
    <form
      action={(form) => {
        form.set("day", toDay(new Date()));
        return beginTalk(form);
      }}
    >
      <section className="overflow-hidden bg-friend">
        <div className="wrap flex flex-wrap gap-x-8">
          <div className="min-w-0 flex-[1_1_22rem] pb-[clamp(1.25rem,4vw,3.25rem)] pt-[clamp(2rem,4vw,3.5rem)]">
            <TalkTitle />
            <fieldset className="mb-5.5 mt-6.5">
              <legend className="sr-only">Who would you like to talk to?</legend>
              <div className="flex flex-wrap gap-3">
                {PARTNERS.map(({ id, name }) => (
                  <label
                    key={id}
                    className="press relative flex flex-[1_1_12rem] items-center gap-3.5 rounded-[1.25rem] bg-[#ffb49b] p-2.5 has-checked:bg-white has-checked:outline-3 has-checked:outline-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink"
                  >
                    <input type="radio" name="partner" value={id} checked={who === id} onChange={() => setWho(id)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                    {friends[id].portrait}
                    <span className="leading-snug">
                      <strong className="block font-display text-[1.4375rem] font-extrabold leading-tight">{name}</strong>
                      {VOICES[id]}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <TopicButton topic={day.id} disabled={disabled} className="btn min-h-15 bg-ink px-7.5 text-[1.1875rem]">
              <Icon name="mic" size={22} />Talk to {friend.name} about my day
            </TopicButton>
            <p className="mt-3.5 text-[0.9375rem]">{note}</p>
          </div>
          <div className="relative flex min-w-0 flex-[1.25_1_22rem] flex-col justify-end">
            <p className="relative z-1 ml-auto max-w-[min(23rem,62%)] rounded-[1.5rem_1.5rem_1.5rem_0.25rem] bg-white px-[clamp(1rem,2vw,1.625rem)] py-[clamp(0.8125rem,1.5vw,1.25rem)] font-display text-[clamp(1.125rem,1.9vw,1.6875rem)] font-bold leading-[1.18] lg:absolute lg:right-0 lg:top-14">
              <span className="sr-only">{friend.name} begins: </span>{openers[day.id]}
            </p>
            {PARTNERS.map(({ id }) => <div key={id} hidden={id !== who} className="-mt-14 lg:mt-auto">{friends[id].scene}</div>)}
          </div>
        </div>
      </section>

      <div className="wrap pt-11">
        {notice}
        <h2 className="title text-[clamp(1.75rem,3vw,2.375rem)]">Or start with one of these</h2>
        <ul className="mt-5 flex flex-wrap gap-3.5">
          {others.map(({ id, name }) => (
            <li key={id} className="flex flex-[1_1_15.5rem]">
              <TopicButton topic={id} disabled={disabled} className="press flex flex-1 flex-col gap-1 rounded-[1.375rem] bg-friend-soft px-5.5 py-5 text-left disabled:opacity-60">
                <span className="mb-2 text-esh"><TopicSign topic={id} /></span>
                <strong className="font-display text-[1.375rem] font-bold leading-tight">{name}</strong>
                <span className="leading-snug">{openers[id]}</span>
              </TopicButton>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}

export const TalkTitle = () => (
  <>
    <h1 className="max-w-[12ch] font-display text-[clamp(2.5rem,5.2vw,4.25rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">Pull up a chair and talk</h1>
    <p className="mt-3.5 max-w-[40ch] text-[1.1875rem] leading-normal">Nobody corrects you while you speak. Your mistakes wait in the report.</p>
  </>
);

function TopicButton({ topic, disabled, className, children }: { topic: string; disabled: boolean; className: string; children: ReactNode }) {
  const { pending, data } = useFormStatus();
  return (
    <button name="topic" value={topic} disabled={disabled || pending} className={className}>
      {pending && data.get("topic") === topic ? "Starting" : children}
    </button>
  );
}
