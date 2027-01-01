import { dayFrom, dayNumber } from "@/lib/quests/days";
import { WEEKS_SHOWN, type DayMark, type Streak } from "@/lib/quests/game";
import { showLongDay } from "@/lib/talk/show";
import { streakName } from "./streak";

const LOOKS: Record<DayMark["mark"], { says: string; look: string }> = {
  practised: { says: ": practised", look: "bg-friend font-bold" },
  rest: { says: ": rest day", look: "bg-white text-[0.875rem] font-bold text-esh" },
  missed: { says: "", look: "bg-[#fff3ee] text-soft" },
  open: { says: ": today", look: "font-bold shadow-[inset_0_0_0_2.5px_var(--color-ink)]" },
};

/** The days of practice in the last four weeks, as a calendar. */
export function Month({ streak }: { streak: Streak }) {
  const { month, now, best } = streak;
  const today = month.at(-1)!.day;
  const first = dayNumber(month[0].day);
  const later = Array.from({ length: WEEKS_SHOWN * 7 - month.length }, (_, i) => dayFrom(first + month.length + i));
  return (
    <section aria-labelledby="month" className="tile bg-friend-soft">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="month" className="font-display text-[1.75rem] font-extrabold leading-tight">{now ? streakName(now) : "Your practice days"}</h2>
        {best > 0 && <strong>{now === best ? "Your best so far" : `Your best: ${best}`}</strong>}
      </div>
      <p className="mb-4 mt-1">You can miss one day in any 7. It does not break your row.</p>
      <div aria-hidden className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[0.9375rem] font-bold">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name) => <span key={name}>{name}</span>)}
      </div>
      <ol aria-label={`Practice days since ${showLongDay(month[0].day)}`} className="grid grid-cols-7 gap-1.5">
        {month.map(({ day, mark }) => (
          <li
            key={day}
            aria-current={day === today ? "date" : undefined}
            className={`grid h-11.5 place-items-center rounded-[0.8125rem] tabular-nums ${LOOKS[mark].look} ${day === today && mark === "practised" ? "shadow-[inset_0_0_0_2.5px_var(--color-ink)]" : ""}`}
          >
            <span aria-hidden>{mark === "rest" ? "rest" : dateOf(day)}</span>
            <span className="sr-only">{showLongDay(day)}{LOOKS[mark].says}</span>
          </li>
        ))}
        {later.map((day) => <li key={day} aria-hidden className="grid h-11.5 place-items-center tabular-nums text-soft">{dateOf(day)}</li>)}
      </ol>
    </section>
  );
}

const dateOf = (day: string) => Number(day.slice(-2));
