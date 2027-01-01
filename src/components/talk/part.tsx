"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "../look/icon";

/** One closed part of a report. Opening one closes the others of its group, so the page stays short. */
export const Part = ({ id, title, aside, group = "report-part", open, children }: {
  id: string;
  title: string;
  /** A few words at the right, such as the result. */
  aside?: string;
  group?: string;
  open?: boolean;
  children: ReactNode;
}) => (
  <details id={id} name={group} open={open} className="part scroll-mt-4 rounded-[1.25rem] bg-mist px-5 open:bg-interview-soft sm:px-6">
    <summary className="flex min-h-16 items-center gap-3.5 py-3">
      <h3 className="min-w-0 grow text-[1.0625rem] font-bold leading-snug">{title}</h3>
      {aside && <span className="max-w-[45%] shrink-0 text-right text-[0.9375rem] leading-snug text-soft">{aside}</span>}
      <Icon name="plus" className="part-sign" />
    </summary>
    <div className="pb-6 pt-1">{children}</div>
  </details>
);

/** Wraps a report. A link on the page that points into something closed opens it. */
export function Parts({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function open(hash: string) {
      // Pages that were visited before stay in the document, so only this report is searched.
      const target = hash.length > 1 ? box.current!.querySelector(`#${CSS.escape(hash.slice(1))}`) : null;
      if (!target) return;
      let closed = target.closest("details");
      if (!closed) return;
      const own = closed === target;
      while (closed) {
        closed.open = true;
        closed = closed.parentElement?.closest("details") ?? null;
      }
      // Waits until the part that was open has closed, because that moves the page.
      requestAnimationFrame(() => target.scrollIntoView({ block: own ? "start" : "nearest" }));
    }
    function follow(event: MouseEvent) {
      const link = (event.target as Element).closest('a[href^="#"]');
      if (link) open(link.getAttribute("href")!);
    }
    open(location.hash);
    document.addEventListener("click", follow);
    return () => document.removeEventListener("click", follow);
  }, []);
  return <div ref={box} className={className}>{children}</div>;
}
