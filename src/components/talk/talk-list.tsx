import Link from "next/link";
import type { Day } from "@/lib/review";
import { showLength, showWhen } from "@/lib/talk/show";
import type { PastTalk } from "@/lib/talk/store";
import { splitPraise } from "@/lib/talk/summary";
import { Portrait } from "../look/drawings";
import { Icon } from "../look/icon";
import { Photo } from "../look/photo";

/** What came out of a talk, in a few words. */
export function outcome({ ended, mistakes, praise }: PastTalk): string {
  if (!ended) return "Not finished";
  if (mistakes === null) return "Open to make the report";
  return splitPraise(praise ?? "").headline || countMistakes(mistakes);
}

export const countMistakes = (count: number) => (count === 1 ? "1 mistake explained" : `${count} mistakes explained`);

export const talkHref = ({ id, interview }: PastTalk) => `/${interview ? "interview" : "talk"}/${id}`;

export const Who = ({ talk: { interview, partner }, className }: { talk: PastTalk; className: string }) =>
  interview ? <Photo who={partner.id} className={className} /> : <Portrait who={partner.id} className={className} />;

/** The last few talks or interviews, newest first. */
export const TalkList = ({ talks, today }: { talks: PastTalk[]; today: Day }) => (
  <ul className="mt-2">
    {talks.map((talk) => (
      <li key={talk.id} className="border-t border-line">
        <Link href={talkHref(talk)} className="press flex items-center gap-4 bg-white py-3.5 leading-snug">
          <Who talk={talk} className="size-14 rounded-2xl" />
          <span className="min-w-0 flex-1">
            <strong className="text-lg">{talk.topic} with {talk.partner.name}</strong>
            <span className="block text-[0.9375rem] text-soft">{showWhen(talk.day, today)}, {showLength(talk.speechMs)} of speaking</span>
            {outcome(talk)}
          </span>
          <Icon name="arrow" />
        </Link>
      </li>
    ))}
  </ul>
);
