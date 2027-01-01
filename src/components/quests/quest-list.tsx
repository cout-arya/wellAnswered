import Link from "next/link";
import type { ReactNode } from "react";
import { POINTS, type Game } from "@/lib/quests/game";
import { Icon } from "../look/icon";
import { Bar, percent } from "./bar";

const TONES: Record<string, "friend" | "interview" | "strong"> = { "/interview": "interview", "/rounds": "interview", "/puzzles": "strong" };

/** The three quests of today. The first is always for a talk, and `talk` is the button that starts one at once. */
export const QuestList = ({ quests, talk }: Pick<Game, "quests"> & { talk: ReactNode }) => (
  <ol className="mt-4">
    {quests.map((quest, i) => (
      <li key={quest.id} className="flex flex-wrap items-center gap-x-5 gap-y-3.5 border-t border-line py-5 last:pb-0">
        <span
          aria-hidden
          className={`grid size-12 shrink-0 place-items-center rounded-[0.9375rem] text-[0.9375rem] font-bold tabular-nums ${
            quest.finished ? "bg-ess text-white" : "bg-mist shadow-[inset_0_0_0_1.5px_var(--color-edge)]"
          }`}
        >
          {quest.finished ? <Icon name="check" size={24} /> : `${percent(quest.done, quest.target)}%`}
        </span>
        <div className="min-w-0 flex-[1_1_15rem]">
          <h3 className="font-display text-[1.3125rem] font-bold leading-tight">{quest.name}</h3>
          <p className="mb-2.5 mt-1 max-w-[56ch] text-[0.9375rem] leading-snug text-soft">{quest.hint}</p>
          <Bar done={quest.done} target={quest.target} label={quest.name} tone={TONES[quest.href] ?? "friend"} />
          <p className="mt-1.5 text-[0.9375rem] font-bold">{quest.finished ? `Done, ${POINTS.quest} points` : quest.show(quest.done)}</p>
        </div>
        {!quest.finished && (i === 0 ? talk : <Link href={quest.href} className="btn-quiet">{quest.action}</Link>)}
      </li>
    ))}
  </ol>
);
