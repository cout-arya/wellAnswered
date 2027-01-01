"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { check } from "../request";

/** Asks for the feedback on three rounds, and shows it when it is ready. */
export function ReviewMaker({ id }: { id: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const working = useRef(false);

  const make = useCallback(async () => {
    if (working.current) return;
    working.current = true;
    setError(null);
    try {
      await check(fetch(`/api/rounds/${id}/review`, { method: "POST" }));
      router.refresh();
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      working.current = false;
    }
  }, [id, router]);

  useEffect(() => {
    // Waits a moment, because React runs effects twice during development.
    const timer = setTimeout(() => void make());
    return () => clearTimeout(timer);
  }, [make]);

  return error ? (
    <div className="tile bg-sun">
      <p role="alert" className="text-lg"><strong>Your feedback is not ready.</strong> {error}</p>
      <button type="button" className="btn-quiet mt-4" onClick={() => void make()}>Try again</button>
    </div>
  ) : (
    <div role="status" className="tile flex items-center gap-4 bg-interview-soft text-lg">
      <span aria-hidden className="waiting size-5 shrink-0 rounded-full bg-ess" />
      <p>Reading your answer. This takes about 10 seconds.</p>
    </div>
  );
}
