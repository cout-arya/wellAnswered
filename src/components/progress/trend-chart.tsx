"use client";

import { useState } from "react";
import { showDay } from "@/lib/talk/show";
import type { Trend } from "@/lib/trends";

/** Round numbers for the scale at the side, from `bottom` upwards. */
function ticksFor(bottom: number, top: number): number[] {
  const step = [1, 2, 5, 10, 20, 50, 100].find((s) => (top - bottom) / s <= 3) ?? 100;
  const first = Math.floor(bottom / step) * step;
  return Array.from({ length: Math.ceil((top - first) / step) + 1 }, (_, i) => first + i * step);
}

const date = (day: string) => showDay(day).replace(/^\w+, /, "");

/** One measure over time, with the range to aim for behind the line. */
export function TrendChart({ trend }: { trend: Trend }) {
  const { points, low, high, unit, name, aim } = trend;
  const [at, setAt] = useState<number | null>(null);
  const values = points.map((p) => p.value);
  const ticks = ticksFor(Math.min(low, ...values) * 0.8, Math.max(high * 1.1, ...values));
  const [bottom, top] = [ticks[0], ticks.at(-1)!];
  const last = points.length - 1;
  const x = (i: number) => (i / last) * 100;
  const y = (value: number) => 100 - ((value - bottom) / (top - bottom)) * 100;
  const shown = at === null ? null : points[at];
  const step = (by: number) => setAt(Math.min(last, Math.max(0, (at ?? last) + by)));

  return (
    <div className="mt-4">
      <div className="relative ml-9 mr-2 h-42">
        {ticks.map((tick) => (
          <span key={tick} aria-hidden className="absolute -left-9 w-7 -translate-y-1/2 text-right text-[0.875rem] tabular-nums text-soft" style={{ top: `${y(tick)}%` }}>{tick}</span>
        ))}
        <div
          role="img"
          tabIndex={0}
          aria-label={`${name}, ${unit}: from ${points[0].value} on ${showDay(points[0].day)} to ${points[last].value} on ${showDay(points[last].day)}. Aim for ${aim}. Use the arrow keys to read each one.`}
          className="absolute inset-0 touch-pan-y rounded-sm"
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            setAt(Math.min(last, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * last))));
          }}
          onPointerLeave={() => setAt(null)}
          onBlur={() => setAt(null)}
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            step(event.key === "ArrowLeft" ? -1 : 1);
          }}
        >
          {ticks.map((tick) => <span key={tick} className="absolute inset-x-0 border-t border-line" style={{ top: `${y(tick)}%` }} />)}
          <span className="absolute inset-x-0 rounded-md bg-sun" style={{ top: `${y(high)}%`, height: `${y(low) - y(high)}%` }} />
          <span
            className="absolute left-2 text-[0.875rem] font-bold leading-none"
            style={low ? { top: `calc(${y(high)}% + 0.5rem)` } : { bottom: "0.5rem" }}
          >
            Aim: {aim}
          </span>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <polyline
              points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")}
              fill="none" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-field"
            />
          </svg>
          {at !== null && <span className="absolute inset-y-0 border-l border-soft" style={{ left: `${x(at)}%` }} />}
          {points.map((p, i) => (
            <span
              key={p.id}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white ${i === at ? "size-4" : "size-2.5"} ${p.interview ? "bg-ess" : "bg-talk"}`}
              style={{ left: `${x(i)}%`, top: `${y(p.value)}%` }}
            />
          ))}
        </div>
        {shown && (
          <div
            role="status"
            className={`pointer-events-none absolute z-10 w-max max-w-52 rounded-md bg-ink px-3 py-1.5 text-[0.9375rem] leading-snug text-white ${y(shown.value) < 50 ? "bottom-1" : "top-1"} ${x(at!) > 50 ? "-translate-x-[calc(100%+0.75rem)]" : "translate-x-3"}`}
            style={{ left: `${x(at!)}%` }}
          >
            <strong>{shown.value} {unit}</strong>
            <br />
            {showDay(shown.day)}, {shown.name}
          </div>
        )}
      </div>
      <p aria-hidden className="ml-9 mr-2 mt-2 flex justify-between text-[0.875rem] text-soft"><span>{date(points[0].day)}</span><span>{date(points[last].day)}</span></p>
    </div>
  );
}
