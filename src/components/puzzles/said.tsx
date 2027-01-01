import { Fragment } from "react";
import { markChanges, type Puzzle } from "@/lib/puzzles/puzzles";

/** What was said, with a wavy line under the words that change. */
export const Said = ({ puzzle }: { puzzle: Extract<Puzzle, { said?: string }> }) =>
  puzzle.said && (
    <p className="mt-3.5 max-w-[52ch] text-[1.25rem] leading-normal">
      <span>{puzzle.own ? "You said:" : "Many people say:"}</span>{" "}
      <q>
        {markChanges(puzzle.said, puzzle.answer).map(({ word, changed }, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            {changed ? <span className="underline decoration-esh decoration-wavy decoration-2 underline-offset-5">{word}</span> : word}
          </Fragment>
        ))}
      </q>
    </p>
  );
