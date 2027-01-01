import Link from "next/link";
import type { Countdown } from "@/lib/interview/countdown";
import { showDay, showLongDay } from "@/lib/talk/show";
import { Bar } from "../quests/bar";

const LOOKS = {
  today: "bg-ink text-white",
  interview: "bg-ess text-white",
  practise: "bg-white shadow-[inset_0_0_0_2px_var(--color-ess)]",
  free: "bg-white",
};
const SAYS = { today: ", today", interview: ", your interview", practise: ", good for a practice interview", free: "" };

/** The days until the interview, and how much to practise before it. */
export function CountdownTile({ interview }: { interview: Countdown }) {
  const { title, advice, goal, calendar, date, days } = interview;
  const dated = days !== null;
  return (
    <section aria-labelledby="interview" data-testid="countdown" className="tile flex flex-col bg-interview-soft">
      <h2 id="interview" className="font-display text-[1.75rem] font-extrabold leading-tight">{title}</h2>
      <p className="mt-2">{dated && date && <strong>{showLongDay(date)}. </strong>}{advice}</p>
      {calendar.length > 0 && (
        <ol aria-label="The days until your interview" className="mt-5 grid max-h-72 grow auto-rows-fr grid-cols-5 gap-1.5">
          {calendar.map(({ day, mark }) => (
            <li key={day} className={`grid min-h-14 place-items-center rounded-[0.875rem] font-display text-xl font-bold ${LOOKS[mark ?? "free"]}`}>
              <span aria-hidden>{Number(day.slice(8))}</span>
              <span className="sr-only">{showDay(day)}{SAYS[mark ?? "free"]}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-auto pt-5">
        {goal && (
          <>
            <Bar done={goal.done} target={goal.target} label="Practice interviews" tone="strong" track="bg-white" />
            <p className="mt-2 text-[0.9375rem] leading-snug">
              <strong>{goal.done} of {goal.target} in the last 7 days.</strong>
              {calendar.some((c) => c.mark === "practise") && " The outlined days are good for a practice interview."}
            </p>
          </>
        )}
        {!dated && <Link href="/profile" className="btn-quiet">Add the date</Link>}
      </div>
    </section>
  );
}
