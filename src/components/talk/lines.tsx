import type { TalkTurn } from "@/lib/talk/topics";

/** Everything said so far, as two sides of a chat. */
export const Lines = ({ turns, partner, tone = "bg-friend-soft" }: { turns: TalkTurn[]; partner: string; tone?: string }) => (
  <ol className="grid max-w-3xl gap-2.5 pb-2 pt-1">
    {turns.map((turn) => (
      <li
        key={turn.id}
        className={`max-w-[min(38rem,90%)] px-4.5 py-3 leading-snug ${
          turn.speaker === "learner" ? "justify-self-end rounded-[1.25rem_1.25rem_0.25rem_1.25rem] bg-mist" : `justify-self-start rounded-[1.25rem_1.25rem_1.25rem_0.25rem] ${tone}`
        }`}
      >
        <strong>{turn.speaker === "learner" ? "You" : partner}: </strong>
        {turn.text}
      </li>
    ))}
  </ol>
);
