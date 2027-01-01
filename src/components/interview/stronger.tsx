import { Fragment } from "react";
import { HearButton } from "../talk/hear-button";

/** A better answer made from the learner's own facts. A yellow box marks a fact that is missing. */
export function Stronger({ text, src }: { text: string; src: string }) {
  if (!text) return null;
  const pieces = text.split("…");
  return (
    <div className="mt-4 rounded-2xl bg-white px-5 py-4.5">
      <h4 className="font-bold">A stronger answer</h4>
      <p className="mt-1.5 max-w-[60ch] font-display text-xl font-semibold leading-normal">
        {pieces.map((piece, i) => (
          <Fragment key={i}>
            {piece}
            {i < pieces.length - 1 && <mark className="whitespace-nowrap rounded-lg bg-sun px-2 text-ink shadow-[inset_0_0_0_2px_#c98a1b]">your fact</mark>}
          </Fragment>
        ))}
      </p>
      {pieces.length > 1 && <p className="mt-3">In each yellow box, add your own true fact.</p>}
      <p className="mt-3.5"><HearButton src={src}>Hear the stronger answer</HearButton></p>
    </div>
  );
}
