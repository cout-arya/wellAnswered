"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Switching tabs quickly does not ask the server every time. */
const FRESH_FOR_MS = 3000;

/** Reads the page again when someone returns to its tab, because they may have practised in another one, or a new day may have begun. */
export function StayFresh() {
  const router = useRouter();
  useEffect(() => {
    let read = Date.now();
    const again = () => {
      if (document.visibilityState !== "visible" || Date.now() - read < FRESH_FOR_MS) return;
      read = Date.now();
      router.refresh();
    };
    document.addEventListener("visibilitychange", again);
    return () => document.removeEventListener("visibilitychange", again);
  }, [router]);
  return null;
}
