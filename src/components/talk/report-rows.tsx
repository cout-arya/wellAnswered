import Link from "next/link";
import type { Day } from "@/lib/review";
import { showLength, showWhen } from "@/lib/talk/show";
import type { PastTalk } from "@/lib/talk/store";
import { Icon } from "../look/icon";
import { talkHref, Who } from "./talk-list";

/** Talks and interviews as rows in the colour of their side of the table. */
export const ReportRows = ({ talks, today }: { talks: PastTalk[]; today: Day }) => (
  <ul className="mt-3.5 grid gap-2.5">
    {talks.map((talk) => (
      <li key={talk.id}>
        <Link
          href={talkHref(talk)}
          className={`press flex items-center gap-4 rounded-[1.375rem] py-3.5 pl-3.5 pr-5 leading-snug sm:gap-5 ${talk.interview ? "bg-interview-soft" : "bg-friend-soft"}`}
        >
          <Who talk={talk} className="size-15 self-start rounded-[1.125rem] sm:self-center" />
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-0.5">
            <span className="min-w-0 flex-[2_1_13rem]">
              <strong className="font-display text-[1.3125rem] font-bold leading-tight">{talk.topic} with {talk.partner.name}</strong>
              <span className="block text-[0.9375rem]">{showWhen(talk.day, today)}</span>
            </span>
            <span className="basis-full sm:flex-[1_1_7.5rem]"><strong className="sm:block">{showLength(talk.speechMs)}</strong>{" "}<span className="text-[0.9375rem]">of speaking</span></span>
            <span className="basis-full sm:flex-[1_1_7.5rem]">
              {!talk.ended ? (
                <strong>Not finished</strong>
              ) : talk.mistakes === null ? (
                <strong>Open to make the report</strong>
              ) : (
                <><strong className="sm:block">{talk.mistakes} {talk.mistakes === 1 ? "mistake" : "mistakes"}</strong>{" "}<span className="text-[0.9375rem]">explained</span></>
              )}
            </span>
          </span>
          <Icon name="arrow" size={22} />
        </Link>
      </li>
    ))}
  </ul>
);
