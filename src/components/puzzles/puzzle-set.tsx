"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { isRight, sentenceOf, type Puzzle } from "@/lib/puzzles/puzzles";
import { POINTS } from "@/lib/quests/game";
import { voiceUrl } from "@/lib/talk/voice";
import { Icon } from "../look/icon";
import { check } from "../request";
import { HearButton } from "../talk/hear-button";
import { Choice } from "./choice";
import { Say } from "./say";
import { Tiles } from "./tiles";

type Result = { puzzle: Puzzle; right: boolean };
type Props = {
  puzzles: Puzzle[];
  spare: Puzzle | null;
  canSpeak: boolean;
  /** How the learner's own mistakes are doing. */
  own: { fixed: number; coming: number };
};

/** Spoken puzzles need Deepgram, so without it the spare takes their place. */
const usable = (puzzles: Puzzle[], spare: Puzzle | null, canSpeak: boolean) =>
  canSpeak ? puzzles : puzzles.flatMap((p) => (p.kind !== "say" ? [p] : spare ? [spare] : []));

/** One set of puzzles, one at a time, with help after each. */
export function PuzzleSet({ puzzles, spare, canSpeak, own }: Props) {
  const [list, setList] = useState(() => usable(puzzles, spare, canSpeak));
  const [at, setAt] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  /** An answer that could not be saved. */
  const [unsaved, setUnsaved] = useState<{ id: string; answer: string } | null>(null);
  /** Answers on their way to the server. */
  const [saving, setSaving] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const puzzle = list[at];
  const result = results[at];

  // Moves screen readers and the keyboard to each new puzzle.
  useEffect(() => {
    if (at) heading.current?.focus();
  }, [at]);

  async function save(id: string, answer: string) {
    setUnsaved(null);
    setSaving((n) => n + 1);
    try {
      await check(
        fetch(`/api/puzzles/${id}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ answer }),
        }),
      );
    } catch {
      setUnsaved({ id, answer });
    } finally {
      setSaving((n) => n - 1);
    }
  }

  function answered(right: boolean, answer?: string) {
    setResults([...results, { puzzle, right }]);
    // A spoken answer that was right is saved already.
    if (answer !== undefined) void save(puzzle.id, answer);
  }

  function skip() {
    const free = spare && !list.some((p) => p.id === spare.id) ? spare : null;
    setList(list.flatMap((p, i) => (i !== at ? [p] : free ? [free] : [])));
  }

  return (
    <div className="wrap flex flex-wrap items-start gap-x-14 gap-y-9 pb-14 pt-8">
      <div className="min-w-0 flex-[2.1_1_min(100%,33rem)]">
        {puzzle ? (
          <>
            <Steps at={at} done={results.length} all={list.length} />
            <h1 ref={heading} tabIndex={-1} className="mt-7 font-display text-[clamp(2.25rem,4.6vw,3.625rem)] font-extrabold leading-[1.04] tracking-[-0.01em] outline-none">{puzzle.title}</h1>
            {puzzle.own && <p className="chip mt-3 bg-sun-mid">Made from your own mistake</p>}

            {result ? (
              <Feedback key={puzzle.id} puzzle={puzzle} right={result.right} last={at + 1 === list.length} onNext={() => setAt(at + 1)} />
            ) : puzzle.kind === "tiles" ? (
              <Tiles key={puzzle.id} puzzle={puzzle} onAnswer={(answer) => answered(isRight(puzzle, answer), answer)} />
            ) : puzzle.kind === "choice" ? (
              <Choice key={puzzle.id} puzzle={puzzle} onAnswer={(answer) => answered(isRight(puzzle, answer), answer)} />
            ) : (
              <Say key={puzzle.id} puzzle={puzzle} onRight={() => answered(true)} onGiveUp={() => answered(false, "")} onSkip={skip} />
            )}
            {unsaved && <NotSaved onRetry={() => void save(unsaved.id, unsaved.answer)} />}
          </>
        ) : (
          <Finished
            results={results}
            saving={saving > 0}
            unsaved={unsaved && (() => void save(unsaved.id, unsaved.answer))}
            heading={heading}
          />
        )}
      </div>
      <div className="grid min-w-0 flex-[1_1_min(100%,20rem)] gap-5">
        {list.length > 0 && <SetList list={list} at={at} results={results} />}
        <ComingBack {...own} />
      </div>
    </div>
  );
}

const Steps = ({ at, done, all }: { at: number; done: number; all: number }) => (
  <>
    <p className="flex justify-between gap-4 font-bold"><span data-testid="place">Puzzle {at + 1} of {all}</span><span>{done} done</span></p>
    <div aria-hidden className="mt-2.5 flex gap-1.5">
      {Array.from({ length: all }, (_, i) => (
        <span key={i} className={`h-3 flex-1 rounded-full ${i < done ? "bg-ink" : i === at ? "bg-friend" : "bg-[#f3d999]"}`} />
      ))}
    </div>
  </>
);

/** Where a puzzle comes from, without giving the answer away. */
const source = ({ id, own }: Puzzle) =>
  own ? "From your own mistake" : /^(fix|say)-/.test(id) ? "A mistake many people make" : /^(odd|word)-/.test(id) ? "Words for interviews" : "Everyday English";

const SetList = ({ list, at, results }: { list: Puzzle[]; at: number; results: Result[] }) => {
  const mine = list.filter((p) => p.own).length;
  return (
    <section aria-labelledby="set" className="tile rounded-[1.625rem] bg-white">
      <h2 id="set" className="font-display text-[1.5rem] font-bold leading-tight">Your set of {list.length}</h2>
      {mine > 0 && <p className="mt-0.5 text-[0.9375rem] text-soft">{mine === 1 ? "One is made from your own mistake." : `${mine} are made from your own mistakes.`}</p>}
      <ol className="mt-3.5">
        {list.map((puzzle, i) => {
          const result = results[i] as Result | undefined;
          return (
            <li key={puzzle.id} aria-current={i === at ? "step" : undefined} className="flex items-center gap-3.5 border-t border-line py-3 leading-snug last:pb-0">
              <span
                aria-hidden
                className={`grid size-9.5 shrink-0 place-items-center rounded-[0.8125rem] font-display text-lg font-extrabold ${result ? (result.right ? "bg-ess text-white" : "bg-sun") : i === at ? "bg-friend" : "bg-mist"}`}
              >
                {result ? <Icon name={result.right ? "check" : "again"} size={19} /> : i + 1}
              </span>
              <span>
                <strong>{puzzle.title}</strong>
                <span className="block text-[0.9375rem] text-soft">{result ? (result.right ? "Right" : "Comes back tomorrow") : source(puzzle)}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

const ComingBack = ({ fixed, coming }: Props["own"]) => (
  <section aria-labelledby="coming" className="tile rounded-[1.625rem] bg-ink text-white">
    <h2 id="coming" className="font-display text-[1.5rem] font-bold leading-tight">Your mistakes come back</h2>
    <p className="mt-2 text-pale">A puzzle you get wrong returns tomorrow. One you get right returns later, until it is easy.</p>
    {fixed + coming > 0 && (
      <dl className="mt-4.5 flex gap-7">
        {[[fixed, "put right", "text-friend"], [coming, "coming back", "text-sun"]].map(([count, name, colour]) => (
          <div key={name} className="flex flex-col-reverse">
            <dt>{name}</dt>
            <dd className={`font-display text-[2.75rem] font-extrabold leading-none tabular-nums ${colour}`}>{count}</dd>
          </div>
        ))}
      </dl>
    )}
  </section>
);

const NotSaved = ({ onRetry }: { onRetry: () => void }) => (
  <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-[1.25rem] bg-friend px-5 py-4 font-bold">
    <p>Your answer was not saved. Check your connection.</p>
    <button type="button" className="btn-quiet" onClick={onRetry}>Save it again</button>
  </div>
);

const shownAnswer = (puzzle: Puzzle) =>
  puzzle.id.startsWith("word-") && puzzle.kind === "choice" ? `${puzzle.text}: ${puzzle.answer}` : sentenceOf(puzzle);

function Feedback({ puzzle, right, last, onNext }: { puzzle: Puzzle; right: boolean; last: boolean; onNext: () => void }) {
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => next.current?.focus(), []);
  const hasVoice = !/^(odd|word)-/.test(puzzle.id);
  return (
    <div className="mt-6 rounded-[1.625rem] bg-white p-6 sm:p-7">
      <div role="status">
        <p className="flex items-center gap-2.5 text-[1.25rem] font-extrabold">
          <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-xl ${right ? "bg-ess text-white" : "bg-sun"}`}><Icon name={right ? "check" : "again"} /></span>
          {right ? "Yes, that’s right." : "Not this time. Here is the answer."}
        </p>
        <p className="mt-4 max-w-[30ch] font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-extrabold leading-[1.14]" data-testid="answer">{shownAnswer(puzzle)}</p>
        <p className="mt-3 max-w-[56ch] text-[1.1875rem] leading-normal">{puzzle.why}</p>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button ref={next} type="button" className="btn bg-ink" onClick={onNext}>{last ? "Finish" : "Next puzzle"}<Icon name="arrow" size={18} /></button>
        {hasVoice && <HearButton src={voiceUrl("puzzle", puzzle.id)}>Hear it</HearButton>}
      </div>
    </div>
  );
}

function Finished({
  results,
  saving,
  unsaved,
  heading,
}: {
  results: Result[];
  saving: boolean;
  /** Saves an answer again, when one is not saved yet. */
  unsaved: (() => void) | null;
  heading: React.RefObject<HTMLHeadingElement | null>;
}) {
  const router = useRouter();
  const [opening, start] = useTransition();
  const right = results.filter((r) => r.right).length;
  const back = results.filter((r) => !r.right);
  return (
    <div>
      <h1 ref={heading} tabIndex={-1} className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-extrabold leading-none tracking-[-0.01em] outline-none">
        {results.length ? `${right} of ${results.length} right` : "Nothing left in this set"}
      </h1>
      {results.length > 0 && <p className="mt-4 max-w-[46ch] text-[1.25rem]">You earned {results.length * POINTS.puzzle} points. Wrong answers count too, because you practised.</p>}
      {back.length > 0 && (
        <section aria-labelledby="back" className="tile mt-7 rounded-[1.625rem] bg-white">
          <h2 id="back" className="font-display text-[1.5rem] font-bold leading-tight">{back.length === 1 ? "This one comes back tomorrow" : "These come back tomorrow"}</h2>
          <ul className="mt-3">
            {back.map(({ puzzle }) => <li key={puzzle.id} className="border-t border-line py-3 text-[1.1875rem] leading-snug last:pb-0">{shownAnswer(puzzle)}</li>)}
          </ul>
        </section>
      )}
      {unsaved && <NotSaved onRetry={unsaved} />}
      {/* The next page counts these answers, so they are saved first. */}
      {saving ? (
        <p role="status" className="mt-7 text-lg font-bold">Saving your answers.</p>
      ) : (
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" className="btn min-h-15 bg-ink px-8 text-[1.1875rem]" disabled={opening} onClick={() => start(() => router.refresh())}>
            {opening ? "Choosing" : "More puzzles"}
          </button>
          <Link href="/today" className="btn min-h-15 bg-sun-mid text-ink">Back to today</Link>
        </div>
      )}
    </div>
  );
}
