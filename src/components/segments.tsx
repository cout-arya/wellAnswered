"use client";

import { useState } from "react";

/** A few short options side by side, where one is always chosen. */
export function Segments<T extends string>({
  name,
  legend,
  hidden = false,
  options,
  chosen,
  onChoose,
}: {
  name: string;
  legend: string;
  /** Hides the legend from sight when the words beside it say the same. */
  hidden?: boolean;
  options: readonly { id: T; name: string }[];
  /** What is chosen at first. With `onChoose`, it is what is chosen now. */
  chosen: T;
  onChoose?: (id: T) => void;
}) {
  // Kept here, because React empties a form after it is sent.
  const [own, setOwn] = useState<T>(chosen);
  const value = onChoose ? chosen : own;
  return (
    <fieldset className="min-w-0">
      <legend className={hidden ? "sr-only" : "pb-2 font-bold"}>{legend}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((option) => (
          <label
            key={option.id}
            className="press relative flex min-h-12 items-center rounded-[0.9375rem] bg-white px-5 font-bold shadow-[inset_0_0_0_1.5px_var(--color-edge)] has-checked:bg-ink has-checked:text-white has-checked:shadow-none has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={value === option.id}
              onChange={() => {
                setOwn(option.id);
                onChoose?.(option.id);
              }}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
            {option.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
