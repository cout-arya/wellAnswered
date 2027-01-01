import { COVERED_NAMES, mainAnswer, type InterviewReview } from "@/lib/interview/plan";
import type { Retry } from "@/lib/interview/store";
import { TYPE_NAMES } from "@/lib/questions";
import type { Talk } from "@/lib/talk/store";
import { voiceUrl } from "@/lib/talk/voice";
import { Icon } from "../look/icon";
import { HearMyself } from "../talk/hear-button";
import { Part } from "../talk/part";
import { FIX_TONES } from "../talk/report-details";
import { RetryAnswer } from "./retry";
import { Stronger } from "./stronger";

/** The most useful changes: what was said, and what to say instead. */
export const Fixes = ({ fixes }: { fixes: InterviewReview["fixes"] }) => (
  <ol className="mt-5.5 grid gap-4.5 md:auto-cols-fr md:grid-flow-col">
    {fixes.map((fix, i) => (
      <li key={i} className={`tile flex flex-col ${FIX_TONES[i % FIX_TONES.length]}`}>
        <div className="flex items-center justify-between gap-3">
          <span aria-hidden className="font-display text-[2.75rem] font-extrabold leading-none">{i + 1}</span>
          <span className="text-[0.9375rem] font-bold">Question {fix.question + 1}</span>
        </div>
        <h3 className="mt-2.5 font-display text-2xl font-bold leading-tight">{fix.title}</h3>
        <p className="mt-2 max-w-[60ch]">{fix.why}</p>
        {fix.quote && <p className="mt-3 max-w-[60ch]">You said: &ldquo;{fix.quote}&rdquo;</p>}
        {fix.instead && <p className="mt-2 max-w-[60ch] text-[1.1875rem] font-extrabold leading-snug">Say: &ldquo;{fix.instead}&rdquo;</p>}
        <p className="mt-auto pt-4.5">
          <a href={`#answer-${fix.question + 1}`} className="btn-quiet"><Icon name="mic" size={18} />Answer it again</a>
        </p>
      </li>
    ))}
  </ol>
);

/** Every question that was reached, with feedback and a way to try again. */
export function QuestionReviews({ talk, review, retries }: { talk: Talk; review: InterviewReview; retries: Retry[] }) {
  // The first answer that can still get better is open, so that nobody has to search for it.
  const weakest = talk.plan!.findIndex((_, question) => review.answers[question] && review.answers[question].covered !== "fully");
  return (
    <ol className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-2.5">
      {talk.plan!.map((planned, question) => {
        const first = mainAnswer(talk.turns, question);
        if (!first) return null;
        const feedback = review.answers[question];
        return (
          <li key={question}>
            <Part
              id={`answer-${question + 1}`}
              group="report-answer"
              title={`${question + 1}. ${planned.text}`}
              aside={feedback ? COVERED_NAMES[feedback.covered] : TYPE_NAMES[planned.type]}
              open={question === weakest}
            >
              {feedback && <p className="max-w-[62ch] text-lg">{feedback.note}</p>}
              <h4 className="mt-3.5 font-bold">You said</h4>
              <p className="max-w-[65ch]">&ldquo;{first.text}&rdquo;</p>
              {feedback && <Stronger text={feedback.stronger} src={voiceUrl("stronger", `${talk.id}.${question}`)} />}
              <RetryAnswer
                talkId={talk.id}
                question={question}
                first={first}
                tries={retries.filter((r) => r.question === question)}
              >
                <HearMyself turnId={first.id} className="btn-quiet min-h-13" />
              </RetryAnswer>
            </Part>
          </li>
        );
      })}
    </ol>
  );
}
