"use client";

import { useState } from "react";
import type { ChoicePuzzle } from "@/lib/puzzles/puzzles";

export function Choice({ puzzle, onAnswer }: { puzzle: ChoicePuzzle; onAnswer: (answer: string) => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [before, after] = (puzzle.text ?? "").split("___");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (chosen) onAnswer(chosen);
      }}
    >
      {puzzle.text && (
        <p className="mt-6 rounded-[1.625rem] bg-white px-5.5 py-6 font-display text-[clamp(1.625rem,3vw,2.25rem)] font-bold leading-snug sm:px-7">
          {before}
          {after !== undefined && (
            <>
              <span aria-hidden className="mx-1 inline-block h-[1.15em] w-24 rounded-[0.625rem] border-2 border-dashed border-ink bg-sun align-[-0.22em]" />
              <span className="sr-only">(gap)</span>
              {after}
            </>
          )}
        </p>
      )}
      <fieldset className="mt-5">
        <legend className="sr-only">Choose one</legend>
        <div className="grid gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(17rem,1fr))]">
          {puzzle.options.map((option) => (
            <label key={option} className="pick press flex min-h-15 items-center gap-3.5 rounded-[1.125rem] bg-white px-5 py-3 text-[1.1875rem] font-bold leading-snug">
              <input type="radio" name={puzzle.id} value={option} checked={chosen === option} onChange={() => setChosen(option)} className="peer" />
              <span aria-hidden className="size-5.5 shrink-0 rounded-full border-2 border-field bg-white peer-checked:border-[7px] peer-checked:border-ink" />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
      <button type="submit" className="btn mt-6 min-h-15 bg-ink px-8 text-[1.1875rem]" disabled={!chosen}>Check answer</button>
    </form>
  );
}
