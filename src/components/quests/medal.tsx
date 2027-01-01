import type { BadgeKind, EarnedBadge } from "@/lib/quests/badges";

/** Each kind of badge has its own shape, and the place where its sign stands. */
const SHAPES: Record<BadgeKind, { path: string; x: number; y: number; earned: string; open: string }> = {
  speaking: {
    path: "M14 8h68a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10H46L26 90V72H14A10 10 0 0 1 4 62V18A10 10 0 0 1 14 8z",
    x: 48, y: 50, earned: "fill-friend", open: "fill-friend-soft",
  },
  interviews: {
    path: "M30 6h36a24 24 0 0 1 24 24v36a24 24 0 0 1-24 24H30A24 24 0 0 1 6 66V30A24 24 0 0 1 30 6z",
    x: 48, y: 59, earned: "fill-interview", open: "fill-interview-soft",
  },
  puzzles: {
    path: "M10 20h24c-4-16 26-16 22 0h24v24c16-4 16 26 0 22v24H10z",
    x: 44, y: 66, earned: "fill-sun-strong", open: "fill-sun",
  },
  return: {
    path: "M48 3l12 10 15-3 5 15 14 7-4 15 7 13-12 10-1 15-15 2-9 13-12-8-12 8-9-13-15-2-1-15-12-10 7-13-4-15 14-7 5-15 15 3z",
    x: 48, y: 59, earned: "fill-ink", open: "fill-mist",
  },
};

/** A badge: full colour once it is earned, and a dashed edge before. */
export const Medal = ({ badge: { kind, sign, earned }, className }: { badge: EarnedBadge; className: string }) => {
  const shape = SHAPES[kind];
  return (
    <svg viewBox="-3 -3 104 104" aria-hidden className={`block shrink-0 overflow-visible ${className}`}>
      <path
        d={shape.path}
        strokeWidth="2.5"
        strokeDasharray="6 6"
        strokeLinejoin="round"
        className={earned ? shape.earned : `${shape.open} stroke-field`}
      />
      <text
        x={shape.x}
        y={shape.y}
        textAnchor="middle"
        className={`font-display font-extrabold ${sign.length > 2 ? "text-[27px]" : "text-[33px]"} ${earned && kind === "return" ? "fill-white" : "fill-ink"}`}
      >
        {sign}
      </text>
    </svg>
  );
};
