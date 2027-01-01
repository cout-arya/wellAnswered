/** Simple line drawings that stand beside words. They are never the only label. */
const PATHS = {
  today: "M4 11l8-7 8 7v9h-6v-6h-4v6H4z",
  talk: "M4 5h16v11H10l-5 4v-4H4z",
  interview: "M3 6h12v12H3zM15 10l6-3v10l-6-3",
  puzzles: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  progress: "M5 20V11M12 20V4M19 20v-6",
  user: "M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21c1-5 4-7 8-7s7 2 8 7",
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6",
  end: "M3 14c0-6 18-6 18 0v2l-5-1v-3c-2-.7-6-.7-8 0v3l-5 1Z",
  arrow: "M5 12h14M13 6l6 6-6 6",
  check: "M5 12.5l4.5 4.5L19 7",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  captions: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3",
  help: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.5M12 16.8v.1",
  lock: "M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  speaker: "M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11",
  down: "M12 4v11M7 10.5l5 5 5-5M5 20h14",
  doc: "M6 3h8l4 4v14H6zM9 12h6M9 16h6",
  clock: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3.5 2",
  target: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
  star: "M12 4l2.5 5.2 5.5.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.5-.8z",
  book: "M5 4h9a4 4 0 0 1 4 4v12H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  again: "M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4",
  out: "M14 4h6v16h-6M4 12h11M11 8l4 4-4 4",
  pen: "M4 20l1-5L16 4l4 4L9 19z",
  sun: "M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4",
  close: "M6 6l12 12M18 6L6 18",
} as const;

/** Filled shapes, for controls that play sound. */
const SOLID = { play: "M8 5l11 7-11 7z", pause: "M7 5h4v14H7zM13 5h4v14h-4z", stop: "M6 6h12v12H6z" } as const;

export type IconName = keyof typeof PATHS | keyof typeof SOLID;

export const Icon = ({ name, size = 20, className = "" }: { name: IconName; size?: number; className?: string }) => {
  const solid = name in SOLID;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden
      className={`block shrink-0 ${className}`}
      fill={solid ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={solid ? SOLID[name as keyof typeof SOLID] : PATHS[name as keyof typeof PATHS]} />
    </svg>
  );
};
