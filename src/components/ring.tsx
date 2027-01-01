const RADIUS = 92;
const AROUND = 2 * Math.PI * RADIUS;

/** A clock that empties. `share` is what is left, from 0 to 1. */
export const Ring = ({ share, value, word, timer }: {
  share: number;
  value: string;
  word: string;
  /** Set while time is running. */
  timer?: boolean;
}) => (
  <div className="relative w-[clamp(11.5rem,22vw,18.75rem)]">
    <svg viewBox="0 0 208 208" aria-hidden className="block w-full">
      <circle cx="104" cy="104" r={RADIUS} strokeWidth="16" className="fill-white stroke-interview-mid" />
      <circle
        cx="104" cy="104" r={RADIUS} fill="none" strokeWidth="16" strokeLinecap="round" transform="rotate(-90 104 104)"
        strokeDasharray={`${(AROUND * share).toFixed(1)} ${AROUND.toFixed(1)}`}
        className={share > 0 ? "stroke-ink" : "stroke-transparent"}
      />
    </svg>
    <p className="absolute inset-0 grid place-content-center text-center">
      <span role={timer ? "timer" : undefined} className="font-display text-[clamp(3rem,6vw,5rem)] font-extrabold leading-none tabular-nums">{value}</span>
      <strong className="mt-1">{word}</strong>
    </p>
  </div>
);
