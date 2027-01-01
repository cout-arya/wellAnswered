"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteStory } from "@/app/interview-actions";
import type { Story } from "@/lib/interview/stories";
import { findTheme } from "@/lib/interview/themes";
import { voiceUrl } from "@/lib/talk/voice";
import { Icon } from "../look/icon";
import { HearButton } from "../talk/hear-button";
import { PractiseButton } from "./practise-button";

const QUIET = "press inline-flex min-h-11.5 items-center gap-1.5 rounded-sm bg-interview-soft px-2.5 font-bold disabled:opacity-60";

/** One story. Opening it closes the others. */
export function StoryCard({ story, open }: { story: Story; open: boolean }) {
  const [deleting, start] = useTransition();
  return (
    <li>
      <details name="story" open={open} className="part group rounded-[1.375rem] bg-mist px-[clamp(1.25rem,2.6vw,2.125rem)] open:rounded-[1.625rem] open:bg-interview-soft">
        <summary className="flex items-center justify-between gap-4 py-4 group-open:pt-7">
          <span>
            <span className="text-[0.9375rem] text-soft group-open:font-bold group-open:text-ink">{findTheme(story.theme)?.name}</span>
            <h2 className="font-display text-[1.4375rem] font-bold leading-tight group-open:text-[clamp(1.75rem,3vw,2.375rem)] group-open:font-extrabold">{story.title}</h2>
          </span>
          <Icon name="plus" size={22} className="part-sign" />
        </summary>
        <dl className="mb-5 mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(17.5rem,100%),1fr))] gap-3.5">
          {([["Situation", story.situation], ["Action", story.action], ["Result", story.result]] as const).map(([name, text]) => (
            <div key={name} className="rounded-[1.125rem] bg-white px-5 py-4.5">
              <dt className="font-display text-[1.1875rem] font-bold">{name}</dt>
              <dd className="mt-1">{text}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2 pb-7">
          <PractiseButton story={story.id} label={story.title} look="main">Practise telling it</PractiseButton>
          {/* A changed story has a new address, so an old recording is never played. */}
          <HearButton src={`${voiceUrl("story", story.id)}&v=${story.updated}`} label={story.title} className={`${QUIET} ml-2`} />
          <Link href={`/stories/${story.id}`} className={QUIET}>
            <Icon name="pen" size={18} /><span>Edit <span className="sr-only">{story.title}</span></span>
          </Link>
          <button
            type="button"
            disabled={deleting}
            onClick={() => window.confirm(`Delete “${story.title}”?`) && start(() => deleteStory(story.id))}
            className={QUIET}
          >
            <Icon name="trash" size={18} /><span>Delete <span className="sr-only">{story.title}</span></span>
          </button>
        </div>
      </details>
    </li>
  );
}
