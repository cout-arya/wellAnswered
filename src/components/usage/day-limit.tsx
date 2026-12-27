import Link from "next/link";

/** Says why nothing new can be started today, and what can still be done. */
export const DayLimit = ({ reason }: { reason: string }) => (
  <div role="status" className="mt-7 max-w-3xl rounded-lg bg-warm px-6 py-6 text-lg sm:px-8">
    <p className="font-display text-2xl font-bold">That is all for today</p>
    <p className="mt-1.5 max-w-[60ch]">{reason} Until then you can read your reports and do puzzles.</p>
    <div className="mt-4 flex flex-wrap gap-3">
      <Link href="/reports" className="btn-quiet inline-flex items-center">Read my reports</Link>
      <Link href="/puzzles" className="btn-quiet inline-flex items-center">Do puzzles</Link>
    </div>
  </div>
);
