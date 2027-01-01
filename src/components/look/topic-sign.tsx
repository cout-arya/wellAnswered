/** A small drawing for each topic of everyday talk. */
const SIGNS: Record<string, string> = {
  day: "M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5",
  food: "M5 11h14a7 7 0 0 1-14 0zM4 20h16M9 4c-1 2 1 2 0 4M14 4c-1 2 1 2 0 4",
  people: "M9 5.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M3 20c0-4 2.5-6 6-6s6 2 6 6M16 6a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3 2.7 3 5.5",
  weekend: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4",
  fun: "M9 18V6l11-2v12M6.5 15.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M17.5 13.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5",
  place: "M4 20V9l6-4v15M10 20V11h10v9M3 20h18M13.5 14.5h3M13.5 17h3M6.5 11v.1M6.5 14v.1",
  work: "M3 9l9-5 9 5-9 5zM7 11.5V17c3 2 7 2 10 0v-5.5",
  dreams: "M3 12l18-8-6 17-4-7zM11 14l10-10",
};

export const TopicSign = ({ topic }: { topic: string }) => (
  <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="block">
    <path d={SIGNS[topic] ?? SIGNS.day} />
  </svg>
);
