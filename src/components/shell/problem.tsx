"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Message } from "./message";

/** Shown in place of a page that could not load, such as when the database is away. */
export function Problem({ retry }: { error: unknown; retry: () => void }) {
  const [pending, start] = useTransition();
  return (
    <Message
      title="This page could not load"
      actions={
        <>
          <button type="button" className="btn bg-ink" disabled={pending} onClick={() => start(retry)}>
            {pending ? "Trying" : "Try again"}
          </button>
          <Link href="/" className="btn bg-white text-ink">Go to the home page</Link>
        </>
      }
    >
      Your saved work is safe. Check your internet connection, wait a few
      seconds and try again.
    </Message>
  );
}
