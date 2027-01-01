"use client";

import { useEffect, useState } from "react";
import { AskFirst } from "../account/ask-first";
import { countAnswers, deleteAnswers } from "../baseline/answer-store";
import { countRecordings, deleteRecordings } from "../sound-test/store";
import { Row } from "./section";

const count = async () => (await Promise.all([countAnswers(), countRecordings()])).reduce((sum, n) => sum + n);

function hintFor(kept: number | null, deleted: boolean): string {
  if (kept === null) return "Looking for recordings in this browser.";
  if (deleted) return "Your recordings are deleted. Your reports are still there.";
  if (kept === 0) return "There are none in this browser.";
  return `${kept === 1 ? "1 recording lets" : `${kept} recordings let`} you hear yourself in a report. They are only in this browser.`;
}

/** The learner's own voice, which never leaves the browser after it was checked. */
export function KeptRecordings() {
  const [kept, setKept] = useState<number | null>(null);
  const [deleted, setDeleted] = useState(false);
  useEffect(() => {
    let active = true;
    void count().then((found) => active && setKept(found));
    return () => {
      active = false;
    };
  }, []);

  return (
    <Row title="Recordings in this browser" hint={<span role="status">{hintFor(kept, deleted)}</span>}>
      {Boolean(kept) && (
        <AskFirst
          button="Delete recordings"
          question="Delete all recordings in this browser?"
          yes="Delete them"
          no="Keep them"
          waiting="Deleting"
          act={async () => {
            await Promise.allSettled([deleteAnswers(), deleteRecordings()]);
            const left = await count();
            setKept(left);
            setDeleted(left === 0);
          }}
        />
      )}
    </Row>
  );
}
