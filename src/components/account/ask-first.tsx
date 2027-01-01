"use client";

import { useState, useTransition } from "react";

/** A button for something that cannot be undone. It asks once more, in its own place. */
export function AskFirst({ button, question, yes, no, waiting, act }: {
  button: string;
  question: string;
  yes: string;
  /** Goes back, and is ready for the Enter key. */
  no: string;
  waiting: string;
  act: () => Promise<void>;
}) {
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return <button type="button" className="btn-quiet text-esh" onClick={() => setAsking(true)}>{button}</button>;
  }
  return (
    <div role="group" aria-label={question} className="flex basis-full flex-wrap items-center gap-3 rounded-2xl bg-friend-soft p-4">
      <p className="mr-auto font-bold">{question}</p>
      <button type="button" autoFocus disabled={pending} className="btn-quiet" onClick={() => setAsking(false)}>{no}</button>
      <button
        type="button"
        disabled={pending}
        className="btn min-h-11 rounded-[0.75rem] bg-esh"
        onClick={() =>
          start(async () => {
            await act();
            setAsking(false);
          })
        }
      >
        {pending ? waiting : yes}
      </button>
    </div>
  );
}
