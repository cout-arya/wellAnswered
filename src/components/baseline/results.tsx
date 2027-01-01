import { beginBaseline } from "@/app/profile-actions";
import { ANSWER_S, pace, readMeasures, type BaselineAttempt, type BaselineResult } from "@/lib/baseline";
import { SubmitButton } from "../account/submit-button";
import { PageHead } from "../look/band";
import { ProgressNav } from "../shell/section-nav";

const showDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });

export function BaselineResults({ results }: { results: BaselineResult[] }) {
  const first = results[0];
  const latest = results.length > 1 ? results.at(-1)! : null;
  const start = readMeasures(first);
  const now = latest && readMeasures(latest);
  const shown = latest ?? first;
  const answers = shown.attempts.filter((a) => a.covered !== null);

  return (
    <>
      <PageHead
        title={latest ? "Then and now" : "Where you started"}
        tone="tint"
        nav={<ProgressNav />}
        aside={
          <section aria-labelledby="again" className="flex-[1_1_22rem] rounded-[1.75rem] bg-ink px-6 py-7 text-white sm:px-7.5">
            <h2 id="again" className="font-display text-[1.6875rem] font-bold leading-tight">Ready to compare?</h2>
            <p className="mb-5 mt-2 text-pale">Take the same test again. It needs about 7 minutes in a quiet room, and your first result always stays here.</p>
            <form action={beginBaseline}>
              <SubmitButton className="btn bg-friend text-ink focus-visible:outline-white" waiting="Opening the test">Take the test again</SubmitButton>
            </form>
          </section>
        }
      >
        You took this test on {showDate(first.finishedAt)}{latest && ` and again on ${showDate(latest.finishedAt)}`}. The aims are for 8 weeks of regular practice.
      </PageHead>

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-13 py-12">
        <div className="flex flex-wrap items-start gap-x-14 gap-y-9">
          <section aria-labelledby="start" className="min-w-0 flex-[1.5_1_min(100%,29rem)]">
            <h2 id="start" className="title">Your starting point</h2>
            <div role="region" aria-label="Your numbers" tabIndex={0} className="mt-4 overflow-x-auto">
              <table className="w-full text-left" data-testid="measures">
                <thead>
                  <tr className="border-b-2 border-ink align-bottom">
                    <th scope="col" className="py-3 pr-4">What is measured</th>
                    <th scope="col" className="py-3 pr-4">On {showDate(first.finishedAt)}</th>
                    {latest && <th scope="col" className="py-3 pr-4">On {showDate(latest.finishedAt)}</th>}
                    <th scope="col" className="py-3">Aim for 8 weeks</th>
                  </tr>
                </thead>
                <tbody>
                  {start.map((measure) => (
                    <tr key={measure.id} className="border-b border-line align-top">
                      <th scope="row" className="py-4 pr-4 font-normal">{measure.name}</th>
                      <td className="py-4 pr-4 text-lg font-extrabold leading-snug">{measure.value}</td>
                      {now && <td className="py-4 pr-4 text-lg font-extrabold leading-snug">{now.find((m) => m.id === measure.id)?.value ?? "Not tested"}</td>}
                      <td className="py-4">{measure.target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <Pace result={shown} />
        </div>

        <section aria-labelledby="answers">
          <h2 id="answers" className="title">{latest ? "Your latest answers" : "What you said that day"}</h2>
          <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(25rem,100%),1fr))] gap-4.5">
            {answers.map((answer) => <Answer key={answer.step} answer={answer} />)}
          </div>
        </section>
      </div>
    </>
  );
}

/** Compares reading with speaking, which shows where slow answers come from. */
function Pace({ result }: { result: BaselineResult }) {
  const reading = pace(result.attempts.filter((a) => a.covered === null));
  const speaking = pace(result.attempts.filter((a) => a.covered !== null));
  if (!reading || !speaking) return null;
  const slower = speaking < reading * 0.8;
  const most = Math.max(reading, speaking);
  return (
    <section aria-labelledby="pace" className="tile min-w-0 flex-[1_1_min(100%,22rem)] bg-sun">
      <h2 id="pace" className="font-display text-[1.6875rem] font-bold leading-tight">{slower ? "You read faster than you speak" : "You speak almost as fast as you read"}</h2>
      {([["Reading aloud", reading, "bg-ink"], ["Your own answers", speaking, "bg-talk"]] as const).map(([name, value, colour]) => (
        <div key={name} className="mt-4.5">
          <p className="flex flex-wrap justify-between gap-x-4"><span>{name}</span><strong>{value} words a minute</strong></p>
          <div aria-hidden className={`mt-1.5 h-5 rounded-r-[0.3125rem] ${colour}`} style={{ width: `${(value / most) * 100}%` }} />
        </div>
      ))}
      <p className="mt-5">
        {slower
          ? "You can say English faster than you can plan it. So practice in finding words helps you most."
          : "So finding words is not slowing you down much."}
      </p>
    </section>
  );
}

const count = (many: number, one: string, all = `${one}s`) => `${many} ${many === 1 ? one : all}`;

function Answer({ answer }: { answer: BaselineAttempt }) {
  const seconds = Math.round(answer.speechMs / 1000);
  const length =
    seconds < ANSWER_S.min ? "shorter than the 60-second goal"
      : seconds > ANSWER_S.max ? "longer than the 90-second goal"
        : "a good length";
  return (
    <article className="tile bg-mist">
      <h3 className="font-display text-[1.375rem] font-bold leading-tight">{answer.prompt}</h3>
      <p className="mt-2 text-[0.9375rem]">
        {seconds} seconds, {length}. {answer.covered ? "It answered the question." : "It did not fully answer the question."}{" "}
        {count(answer.longPauses, "long pause")}, {count(answer.fillers, "filler")}, {count(answer.repeats, "repeated word")}.
      </p>
      <blockquote className="mt-3.5 border-t border-edge pt-3.5">{answer.transcript}</blockquote>
    </article>
  );
}
