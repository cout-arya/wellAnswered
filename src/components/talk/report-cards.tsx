import Link from "next/link";
import type { Day } from "@/lib/review";
import { showLength, showWhen } from "@/lib/talk/show";
import type { PastTalk } from "@/lib/talk/store";
import { outcome, talkHref } from "./talk-list";

/** The newest talks and interviews, as cards in the colour of their side of the table. */
export const ReportCards = ({ talks, today, rows = false }: { talks: PastTalk[]; today: Day; rows?: boolean }) => (
  <ul className={`mt-4 grid gap-3.5 ${rows ? "" : "sm:grid-cols-[repeat(auto-fit,minmax(17rem,1fr))]"}`}>
    {talks.map((talk) => (
      <li key={talk.id}>
        <Link
          href={talkHref(talk)}
          className={`press flex h-full flex-col rounded-[1.125rem] px-5 py-4.5 ${talk.interview ? "bg-interview-soft" : "bg-friend-soft"}`}
        >
          <span className="font-display text-[1.25rem] font-bold leading-tight">{talk.topic} with {talk.partner.name}</span>
          <span className="mt-1 text-[0.9375rem] text-soft">{showWhen(talk.day, today)}, {showLength(talk.speechMs)} of speaking</span>
          <span className="mt-2.5 font-bold leading-snug">{outcome(talk)}</span>
        </Link>
      </li>
    ))}
  </ul>
);
