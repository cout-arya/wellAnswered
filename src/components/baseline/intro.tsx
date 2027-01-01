import { beginBaseline } from "@/app/profile-actions";
import { SubmitButton } from "../account/submit-button";
import { PageHead } from "../look/band";
import { Icon, type IconName } from "../look/icon";
import { MissingKeys } from "../missing-keys";
import { ProgressNav } from "../shell/section-nav";

const STEPS: [IconName, string, string, string][] = [
  ["talk", "Your day", "Talk about what you do on a normal day.", "bg-friend-soft"],
  ["book", "Read aloud", "Read one short passage at a comfortable speed.", "bg-sun"],
  ["interview", "Two interview questions", "You get 20 seconds to think before each one.", "bg-interview-soft"],
];

export const BaselineIntro = ({ missing }: { missing: string[] }) => (
  <>
    <PageHead
      title="Find your starting point"
      tone="tint"
      nav={<ProgressNav />}
      aside={
        <section aria-labelledby="ready" className="flex-[1_1_22rem] rounded-[1.75rem] bg-ink px-6 py-7 text-white sm:px-7.5">
          <h2 id="ready" className="font-display text-[1.6875rem] font-bold leading-tight">About 7 minutes</h2>
          <p className="mb-5 mt-2 text-pale">Use a quiet room. You can stop and go on later, because every step is saved when it is done.</p>
          {missing.length === 0 && (
            <form action={beginBaseline}>
              <SubmitButton className="btn bg-friend text-ink focus-visible:outline-white" waiting="Opening the test">Start the test</SubmitButton>
            </form>
          )}
        </section>
      }
    >
      Later results are compared with this one, so speak the way you normally do. Nobody is judging it.
    </PageHead>
    <div className="wrap grid gap-5 py-12">
      <MissingKeys names={missing} />
      <h2 className="title">What you will do</h2>
      <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(18rem,100%),1fr))] gap-4">
        {STEPS.map(([icon, name, text, colour], i) => (
          <li key={name} className={`tile ${colour}`}>
            <span aria-hidden className="grid size-12 place-items-center rounded-[0.9375rem] bg-white"><Icon name={icon} size={24} /></span>
            <h3 className="mt-4 font-display text-[1.5rem] font-bold leading-tight">{i + 1}. {name}</h3>
            <p className="mt-1">{text}</p>
          </li>
        ))}
      </ol>
      <p className="max-w-[62ch]">
        You then see five numbers: long pauses, fillers, speaking speed, complete answers and practice days.
        Each one gets an aim for 8 weeks.
      </p>
    </div>
  </>
);
