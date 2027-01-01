import { forget } from "@/app/talk-actions";
import { Icon } from "../look/icon";
import { Row } from "./section";

/** What the two friends remember, where each thing can be forgotten. */
export const Remembered = ({ memories }: { memories: { id: string; text: string }[] }) => (
  <>
    <Row
      title="What Anu and Dev remember"
      hint={memories.length ? "They use it to ask better questions. Interviewers never see it." : "Nothing yet. They learn about you slowly, while you talk."}
    />
    {memories.length > 0 && (
      <ul className="-mt-1 flex flex-wrap gap-2 pb-4.5">
        {memories.map(({ id, text }) => (
          <li key={id} className="flex items-center rounded-md bg-friend-soft pl-4 font-bold leading-snug">
            <span className="py-2">{text}</span>
            <form action={forget.bind(null, id)}>
              <button aria-label={`Forget: ${text}`} className="press grid size-11.5 place-items-center rounded-md bg-friend-soft"><Icon name="close" size={16} /></button>
            </form>
          </li>
        ))}
      </ul>
    )}
  </>
);
