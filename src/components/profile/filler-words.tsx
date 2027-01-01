"use client";

import { useState } from "react";
import { describe } from "../form";
import { Icon } from "../look/icon";

const MOST = 10;
const split = (text: string) => text.split(",").map((word) => word.trim().toLowerCase()).filter(Boolean);

/** Words that the learner says too often, as a list that grows and shrinks. `saved` has commas between them. */
export function FillerWords({ saved, error }: { saved: string; error?: string }) {
  const [words, setWords] = useState(() => split(saved));
  const [typed, setTyped] = useState("");
  const all = [...new Set([...words, ...split(typed)])];

  function add() {
    setWords(all);
    setTyped("");
  }

  return (
    <>
      {/* A word that was typed but not added is saved too. */}
      <input type="hidden" name="fillerWords" value={all.join(", ")} />
      {words.length > 0 && (
        <ul className="mb-3.5 flex flex-wrap gap-2">
          {words.map((word) => (
            <li key={word} className="flex items-center rounded-md bg-friend-soft pl-4 font-bold">
              {word}
              <button type="button" aria-label={`Remove ${word}`} className="press grid size-11.5 place-items-center rounded-md bg-friend-soft" onClick={() => setWords(words.filter((w) => w !== word))}>
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {words.length < MOST ? (
        <div className="flex flex-wrap gap-2.5">
          <input
            {...describe("fillerWord", false, error)}
            name={undefined}
            aria-label="Another word"
            placeholder="Another word"
            value={typed}
            maxLength={30}
            autoComplete="off"
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              // Enter would save the whole profile.
              e.preventDefault();
              add();
            }}
            className="field w-auto max-w-64 flex-[1_1_10rem]"
          />
          <button type="button" className="btn-quiet min-h-13" disabled={!typed.trim()} onClick={add}>Add</button>
        </div>
      ) : (
        <p className="text-soft">This list is full. Remove a word to add another.</p>
      )}
    </>
  );
}
