import { ANSWER_FRAMES, type QuestionType } from "@/lib/questions";

/** The parts of a full answer, in the order to say them. */
export const AnswerOrder = ({ type }: { type: QuestionType }) => (
  <section aria-labelledby="order">
    <h2 id="order" className="font-display text-[1.1875rem] font-bold">A simple order to follow</h2>
    <ol className="mt-2.5 grid grid-cols-[repeat(auto-fit,minmax(min(9.5rem,100%),1fr))] gap-2.5">
      {ANSWER_FRAMES[type].map((part, i) => (
        <li key={part} className="flex items-center gap-3 rounded-2xl bg-interview-soft px-4 py-3 font-bold leading-tight">
          <span aria-hidden className="font-display text-[1.625rem] font-extrabold leading-none">{i + 1}</span>{part}
        </li>
      ))}
    </ol>
  </section>
);
