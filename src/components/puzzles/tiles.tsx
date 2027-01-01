"use client";

import { useState } from "react";
import type { TilePuzzle } from "@/lib/puzzles/puzzles";
import { Said } from "./said";

const TILE = "min-h-13 rounded-2xl px-4.5 text-[1.25rem] font-bold sm:min-h-14";

/** Builds a sentence by tapping words. Tapping a chosen word puts it back. */
export function Tiles({ puzzle, onAnswer }: { puzzle: TilePuzzle; onAnswer: (answer: string) => void }) {
  const [chosen, setChosen] = useState<number[]>([]);
  return (
    <div>
      <Said puzzle={puzzle} />
      <div
        role="group"
        aria-label="Your sentence"
        data-testid="sentence"
        className="mt-6 flex min-h-36 flex-wrap content-start gap-2.5 rounded-[1.625rem] bg-white p-4 sm:min-h-42 sm:p-5.5"
      >
        {chosen.length === 0 && <p className="self-center text-soft">Tap the words in the right order.</p>}
        {chosen.map((tile) => (
          <button key={tile} type="button" className={`press ${TILE} bg-ink text-white`} onClick={() => setChosen(chosen.filter((t) => t !== tile))}>
            {puzzle.tiles[tile]}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Words to use" data-testid="words" className="mt-4.5 flex min-h-14 flex-wrap gap-2.5">
        {puzzle.tiles.map((word, tile) =>
          chosen.includes(tile) ? (
            <span key={tile} aria-hidden className={`${TILE} inline-flex items-center bg-sun-mid text-transparent`}>{word}</span>
          ) : (
            <button key={tile} type="button" className={`press ${TILE} bg-white shadow-[0_3px_0_#e3c67f]`} onClick={() => setChosen([...chosen, tile])}>{word}</button>
          ),
        )}
      </div>
      <p className="mt-4">{puzzle.said && "You may not need every word. "}Press a word again to put it back.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn min-h-15 bg-ink px-8 text-[1.1875rem]" disabled={!chosen.length} onClick={() => onAnswer(chosen.map((t) => puzzle.tiles[t]).join(" "))}>
          Check answer
        </button>
        <button type="button" className="btn min-h-15 bg-sun-mid text-ink" onClick={() => onAnswer("")}>Show me</button>
      </div>
    </div>
  );
}
