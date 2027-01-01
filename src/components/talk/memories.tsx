import { forget } from "@/app/talk-actions";
import { SubmitButton } from "../account/submit-button";
import { Icon } from "../look/icon";

/** What friends know about the learner. Each thing can be forgotten. */
export const Memories = ({ memories }: { memories: { id: string; text: string }[] }) => (
  <section aria-labelledby="memory" className="tile bg-sun">
    <h2 id="memory" className="font-display text-2xl font-bold leading-tight">What they remember about you</h2>
    <p className="mb-3.5 mt-1.5">They use it to ask better questions. Interviewers never see it.</p>
    <ul className="grid gap-2">
      {memories.map(({ id, text }) => (
        <li key={id} className="flex items-center justify-between gap-3 rounded-md bg-white pl-4 font-bold leading-snug">
          <span className="py-2.5">{text}</span>
          <form action={forget.bind(null, id)}>
            <button aria-label={`Forget: ${text}`} className="press grid size-11.5 place-items-center rounded-md bg-white text-esh"><Icon name="close" size={17} /></button>
          </form>
        </li>
      ))}
    </ul>
    <form action={forget.bind(null, undefined)} className="mt-4">
      <SubmitButton className="btn-quiet bg-transparent shadow-[inset_0_0_0_1.5px_var(--color-ink)]" waiting="Forgetting">Forget all of this</SubmitButton>
    </form>
  </section>
);
