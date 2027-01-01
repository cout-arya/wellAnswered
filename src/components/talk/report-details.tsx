import type { ReactNode } from "react";
import { canFix } from "@/lib/puzzles/puzzles";
import { markMistakes, readReasons, type Area, type Change, type ConfidenceCheck, type Level, type Mistake } from "@/lib/talk/report";
import { weakWords } from "@/lib/talk/sounds";
import type { StoredTurn, Talk } from "@/lib/talk/store";
import { DOTS, type Habit } from "@/lib/talk/summary";
import { voiceUrl } from "@/lib/talk/voice";
import { Icon } from "../look/icon";
import { SayNow } from "../puzzles/say-now";
import { HearButton, HearMyself } from "./hear-button";

/** Mistakes are numbered once, so the talk and the lists point at each other. */
export type Numbered = Mistake & { number: number };

/** The colours of the tiles at the top of a report, in order. */
export const FIX_TONES = ["bg-friend-soft", "bg-interview-soft", "bg-sun"];
const LEVELS: Record<Level, string> = { Strong: "bg-ess", "Getting there": "bg-friend", "Needs work": "bg-esh" };
const LINK = "inline-flex min-h-11 items-center gap-1.5 font-bold text-ess";

/** Three short bars say the same as the word beside them. */
export const LevelBars = ({ level, className = "" }: { level: Level | null; className?: string }) => (
  <span aria-hidden className={`flex gap-1 ${className}`}>
    {[1, 2, 3].map((bar) => (
      <span key={bar} className={`h-2.5 w-7 rounded-full ${level && bar <= DOTS[level] ? LEVELS[level] : "bg-line"}`} />
    ))}
  </span>
);

/** One area of a talk, as a row that opens its details. */
export const AreaRow = ({ area, children }: { area: Area; children: ReactNode }) => (
  <details id={area.id} name="report-part" className="part scroll-mt-4 border-t border-line last:border-b">
    <summary className="flex items-center gap-3.5 py-3.5 leading-snug">
      <span className="min-w-0 grow">
        <strong>{area.name}</strong>
        <span className="block text-[0.9375rem] text-soft">{area.detail}</span>
      </span>
      <span className="shrink-0 text-right">
        <strong>{area.level ?? "No result"}</strong>
        <LevelBars level={area.level} className="mt-1.5 justify-end" />
      </span>
      <Icon name="plus" size={18} className="part-sign text-soft" />
    </summary>
    <div className="pb-5 pt-1">{children}</div>
  </details>
);

/** The mistakes that came most often, each with one sentence to say now. */
export const Habits = ({ top, canSpeak }: { top: Habit[]; canSpeak: boolean }) => (
  <ul className="mt-5.5 grid gap-4.5 md:auto-cols-fr md:grid-flow-col">
    {top.map((habit, i) => (
      <li key={habit.rule} className={`tile flex flex-col ${FIX_TONES[i]}`}>
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-2xl font-bold leading-tight first-letter:uppercase">{habit.rule}</h3>
          {habit.count > 1 && <span className="shrink-0 pt-1 text-[0.9375rem] font-bold">{habit.count} times</span>}
        </div>
        <p className="mt-3">You said: {habit.said}</p>
        <p className="mb-4.5 mt-1.5 text-[1.1875rem] font-extrabold leading-snug">Say: {habit.better}</p>
        <div className="mt-auto">
          <SayNow puzzleId={`say-${habit.id}`} voice={voiceUrl("correction", habit.id)} canSpeak={canSpeak && canFix(habit)} />
        </div>
      </li>
    ))}
  </ul>
);

/** Mistakes about the same point sit together, the most frequent point first. */
export function MistakeGroups({ mistakes, none }: { mistakes: Numbered[]; none: string }) {
  if (!mistakes.length) return <p>{none}</p>;
  const groups = [...Map.groupBy(mistakes, (m) => m.rule.toLowerCase() || "other")].sort((a, b) => b[1].length - a[1].length);
  return (
    <div className="grid gap-6">
      {groups.map(([rule, items]) => (
        <div key={rule}>
          <h4 className="font-display text-xl font-bold first-letter:uppercase">{rule}{items.length > 1 && `, ${items.length} times`}</h4>
          <ul className="mt-2.5 grid gap-5">
            {items.map((m) => (
              <li key={m.id} className="grid grid-cols-[1.75rem_minmax(0,1fr)]">
                <span aria-hidden className="font-extrabold text-esh">{m.number}</span>
                <div>
                  <p className="text-soft">You said: {m.said}</p>
                  <p className="text-[1.1875rem] font-extrabold leading-snug">{m.better}</p>
                  <p className="mt-1 max-w-[62ch]">{m.reason}</p>
                  <HearButton src={voiceUrl("correction", m.id)} label={m.better} className={LINK} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export const WordsToSwap = ({ talk, mistakes, none }: { talk: Talk; mistakes: Numbered[]; none: string }) => (
  <>
    <MistakeGroups mistakes={mistakes} none={none} />
    {Boolean(talk.report?.swaps.length) && (
      <>
        <h4 className="mt-5 font-display text-xl font-bold">Words you used many times</h4>
        <ul className="mt-2 grid gap-2">
          {talk.report!.swaps.map((swap) => (
            <li key={swap.word}><strong>{swap.word}</strong>, {swap.count} times. You could also say: {swap.instead.join(", ")}.</li>
          ))}
        </ul>
      </>
    )}
  </>
);

/** Words that were not clear, each with a way to say it. */
export const UnclearWords = ({ talk, words }: { talk: Talk; words: string[] }) => (
  <ul className="grid gap-2.5">
    {words.map((word) => {
      const place = talk.lesson?.sounds.findIndex((s) => s.word === word) ?? -1;
      const help = talk.lesson?.sounds[place];
      return (
        <li key={word} className="flex items-center justify-between gap-3 rounded-[1.125rem] bg-interview-soft py-3 pl-5 pr-3 leading-snug in-[.part]:bg-white">
          <span className="min-w-0">
            <strong className="text-[1.1875rem]">{word}</strong>{help?.like && <>, <span>say {help.like}</span></>}
            {help?.tip && <span className="block text-[0.9375rem] text-soft">{help.tip}</span>}
          </span>
          {help && <HearButton src={voiceUrl("word", `${talk.id}.${place}`)} label={word} className="btn-quiet" />}
        </li>
      );
    })}
  </ul>
);

export const unclearWords = (spoken: StoredTurn[]) => weakWords(spoken.map((t) => t.sounds)).map(({ word }) => word);

/** How the sounds were checked, and how far to trust it. */
export const SoundNote = ({ talk, spoken, words }: { talk: Talk; spoken: StoredTurn[]; words: string[] }) =>
  spoken.some((t) => t.sounds) ? (
    <p className="max-w-[62ch]">
      {words.length === 0 && "Every word that was checked was clear. "}
      Your words are compared with Indian English, so your accent is not marked
      as a mistake. The check can be wrong, so listen and compare for yourself.
      {talk.plan && " Only your first answer to each question is checked."}
    </p>
  ) : (
    <p className="max-w-[62ch]">
      Pronunciation was not checked this time. It needs your recording, and
      recordings are not kept. Next time it is checked while you speak.
    </p>
  );

/** What was counted in the recording, beside what to aim for. */
export const VoiceTable = ({ checks }: { checks: ConfidenceCheck[] }) => (
  <table className="w-full text-left leading-snug">
    <thead>
      <tr className="border-b-2 border-ink text-[0.9375rem] text-soft">
        <th scope="col" className="w-[38%] pb-2.5 pr-3">What we count</th>
        <th scope="col" className="w-[31%] pb-2.5 pr-3">You</th>
        <th scope="col" className="pb-2.5">Aim</th>
      </tr>
    </thead>
    <tbody>
      {checks.map((check) => (
        <tr key={check.name} className="border-b border-line align-top">
          <th scope="row" className="py-3.5 pr-3">{check.name}</th>
          <td className={`py-3.5 pr-3 font-bold ${check.good ? "text-ess" : "text-esh"}`}>{check.said}<span className="sr-only">, {check.good ? "good" : "to work on"}</span></td>
          <td className="py-3.5 text-soft">{check.aim}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

/** Everything that was said, as a chat. Mistakes are marked, and explained under each answer. */
export const Chat = ({ talk, turns, mistakes, picture }: { talk: Talk; turns: StoredTurn[]; mistakes: Numbered[]; picture: ReactNode }) => (
  <ol className="grid gap-4">
    {turns.map((turn) =>
      turn.speaker === "learner" ? (
        <Answer
          key={turn.id}
          turn={turn}
          natural={talk.report?.natural[turn.id]}
          changes={talk.report?.changes?.[turn.id]}
          mistakes={mistakes.filter((m) => m.turnId === turn.id)}
        />
      ) : (
        <li key={turn.id} className="flex max-w-[90%] items-end gap-3">
          {picture}
          <p className={`min-w-0 rounded-[1.25rem_1.25rem_1.25rem_0.25rem] px-4.5 py-3.5 ${talk.plan ? "bg-white" : "bg-friend-soft"}`}>
            <span className="sr-only">{talk.partner.name}: </span>{turn.text}
          </p>
        </li>
      ),
    )}
  </ol>
);

const Answer = ({ turn, natural, changes, mistakes }: { turn: StoredTurn; natural?: string; changes?: Change[]; mistakes: Numbered[] }) => {
  const reasons = readReasons(turn.text, mistakes, changes);
  return (
    <li className="w-fit max-w-[92%] justify-self-end rounded-[1.25rem_1.25rem_0.25rem_1.25rem] bg-mist px-5 py-3.5 in-[.part]:bg-white">
      <p className="text-lg leading-[1.75]">
        <span className="sr-only">You: </span>
        {markMistakes(turn.text, mistakes).map((piece, i) => {
          if (piece.mistake === undefined) return <span key={i}>{piece.text}</span>;
          const { number } = mistakes[piece.mistake];
          return (
            <a key={i} href={`#mistake-${number}`} className="rounded-[0.3125rem] bg-friend-mid/80 px-1 py-px underline decoration-esh decoration-2 underline-offset-4">
              {piece.text}
              <sup className="ml-0.5 text-[0.8125rem] font-extrabold text-esh"><span className="sr-only">, mistake </span>{number}</sup>
            </a>
          );
        })}
      </p>
      {natural && <p className="mt-2.5 border-t border-edge pt-2.5"><strong>A natural way:</strong> {natural}</p>}
      <div className="flex flex-wrap gap-x-4.5">
        <HearMyself turnId={turn.id} className={LINK} />
        {natural && <HearButton src={voiceUrl("natural", turn.id)} className={LINK}>Hear the natural way</HearButton>}
      </div>
      {reasons.length > 0 && (
        <details>
          <summary className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Why?</summary>
          <ul className="grid gap-4 pb-1.5">
            {reasons.map((reason) => (
              <li key={reason.said} className="grid grid-cols-[1.75rem_minmax(0,1fr)] leading-snug">
                {/* A stronger phrase that was not a mistake has no number. */}
                <strong className="text-esh">
                  {reason.mistakes.map((m, i) => <span key={m} id={`mistake-${mistakes[m].number}`} className="scroll-mt-6">{i > 0 && ", "}{mistakes[m].number}</span>)}
                  {!reason.mistakes.length && <Icon name="star" size={18} className="mt-0.5 text-ess" />}
                </strong>
                <div>
                  <p className="text-soft">You said: {reason.said}</p>
                  <p className="text-lg font-extrabold leading-snug">{reason.better}</p>
                  <p className="mt-1 max-w-[62ch]">{reason.why}</p>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
};
