import Link from "next/link";
import type { ReactNode } from "react";
import { MENTOR } from "@/lib/ai/lesson";
import type { Retry } from "@/lib/interview/store";
import { canFix } from "@/lib/puzzles/puzzles";
import { deepgramConnected } from "@/lib/speech/deepgram";
import { confidenceChecks, readAreas, type Area } from "@/lib/talk/report";
import { showLength, showLongDay } from "@/lib/talk/show";
import { mainAnswers, type Talk } from "@/lib/talk/store";
import { habits, splitPraise } from "@/lib/talk/summary";
import { Fixes, QuestionReviews } from "../interview/report-parts";
import { Band } from "../look/band";
import { Portrait } from "../look/drawings";
import { Icon } from "../look/icon";
import { Photo } from "../look/photo";
import { Mentor } from "./mentor";
import { Part, Parts } from "./part";
import {
  AreaRow, Chat, Habits, LevelBars, MistakeGroups, SoundNote, UnclearWords, unclearWords, VoiceTable, WordsToSwap, type Numbered,
} from "./report-details";
import { ReportMaker } from "./report-maker";

const COUNT = ["", "Change this first", "Change these two things first", "Change these three things first"];
/** So much of a talk is shown at first. */
const LINES_SHOWN = 6;

export function Report({ talk, canReport, retries = [] }: { talk: Talk; canReport: boolean; retries?: Retry[] }) {
  const spoken = talk.turns.filter((t) => t.speaker === "learner");
  const total = spoken.reduce((sum, t) => sum + t.speechMs, 0);
  const mistakes: Numbered[] = talk.report ? talk.mistakes.map((m, i) => ({ ...m, number: i + 1 })) : [];
  const { headline, rest } = splitPraise((talk.report && talk.praise) || "");
  const kind = talk.plan ? "interview" : "talk";
  const picture = (look: string) =>
    talk.interviewer ? <Photo who={talk.interviewer.id} className={look} /> : <Portrait who={talk.partner.id} className={look} />;

  return (
    <article>
      <Band tone={talk.plan ? "interview" : "friend"} className="flex flex-wrap items-end gap-x-12 gap-y-7 py-9 sm:py-11">
        <div className="min-w-0 flex-[1.7_1_28rem]">
          <div className="flex items-center gap-3.5">
            {picture("size-14.5 rounded-[1.125rem]")}
            <p className="leading-snug">
              <strong>{talk.topic.name}, with {talk.partner.name}</strong>
              <br />
              {showLongDay(talk.day)}. <span>You spoke for {showLength(total)}.</span>
            </p>
          </div>
          <h1 className="mt-5 max-w-[20ch] font-display text-[clamp(2.125rem,4.6vw,3.75rem)] font-extrabold leading-[1.04] tracking-[-0.01em]">
            {headline || (talk.report ? "Well done for speaking" : `Well done. That is one more ${kind}`)}
          </h1>
          {rest && <p className="mt-3.5 max-w-[54ch] text-[1.1875rem]">{rest}</p>}
          {!canReport && (
            <p className="mt-3.5 max-w-[54ch] text-[1.1875rem]">
              This {kind} was short, so there is no report. Say a few more sentences next time to get one.
            </p>
          )}
        </div>
        {canReport && (
          <div className="min-w-0 flex-[1_1_21rem]">
            <ReportMaker id={talk.id} kind={kind} hasReport={Boolean(talk.report)} hasLesson={Boolean(talk.lesson)} />
            {talk.lesson && <Mentor id={talk.id} name={MENTOR.name} parts={talk.lesson.parts} />}
          </div>
        )}
      </Band>
      <Band className="py-10 sm:py-12">
        <Parts className="grid grid-cols-[minmax(0,1fr)] gap-12">
          {talk.plan ? (
            <InterviewBody talk={talk} mistakes={mistakes} retries={retries} picture={picture("size-11 rounded-[0.875rem]")} />
          ) : (
            <TalkBody talk={talk} mistakes={mistakes} picture={picture("size-11 rounded-[0.875rem]")} />
          )}
        </Parts>
      </Band>
    </article>
  );
}

type Body = { talk: Talk; mistakes: Numbered[]; picture: ReactNode };

function TalkBody({ talk, mistakes, picture }: Body) {
  const spoken = talk.turns.filter((t) => t.speaker === "learner");
  const top = habits(mistakes, 3);
  const words = unclearWords(spoken);
  const details: Record<Area["id"], ReactNode> = {
    answers: null,
    grammar: <MistakeGroups mistakes={mistakes.filter((m) => m.kind !== "vocabulary")} none="No grammar mistakes were found in this talk." />,
    vocabulary: <WordsToSwap talk={talk} mistakes={mistakes.filter((m) => m.kind === "vocabulary")} none="No wrong words were found in this talk." />,
    pronunciation: <SoundNote talk={talk} spoken={spoken} words={words} />,
    confidence: (
      <>
        <p className="mb-4">Listeners hear confidence in these four things. They are counted from your recording.</p>
        <VoiceTable checks={confidenceChecks(spoken)} />
      </>
    ),
  };
  return (
    <>
      {top.length > 0 && (
        <section aria-labelledby="fixes">
          <h2 id="fixes" className="title">{COUNT[top.length]}</h2>
          <Habits top={top} canSpeak={deepgramConnected()} />
        </section>
      )}
      <div className="flex flex-wrap items-start gap-x-14 gap-y-11">
        <section id="conversation" aria-labelledby="said" className="min-w-0 flex-[1.65_1_min(100%,31rem)]">
          <div className="mb-5.5 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
            <h2 id="said" className="title">What we said</h2>
            {mistakes.length > 0 && <span className="text-[0.9375rem] text-soft">Press a number to see why</span>}
          </div>
          <Chat talk={talk} turns={talk.turns.slice(0, LINES_SHOWN)} mistakes={mistakes} picture={picture} />
          {talk.turns.length > LINES_SHOWN && (
            <details className="part group/rest mt-5">
              <summary className="btn-quiet">
                <span className="group-open/rest:hidden">Show the whole talk</span>
                <span className="hidden group-open/rest:inline">Show less</span>
              </summary>
              <div className="mt-5"><Chat talk={talk} turns={talk.turns.slice(LINES_SHOWN)} mistakes={mistakes} picture={picture} /></div>
            </details>
          )}
        </section>
        <div className="grid min-w-0 flex-[1_1_20rem] grid-cols-[minmax(0,1fr)] gap-9">
          {talk.report && (
            <section aria-labelledby="areas">
              <h2 id="areas" className="mb-3 font-display text-[1.75rem] font-extrabold leading-tight">How you did</h2>
              {readAreas(spoken, mistakes).map((area) => <AreaRow key={area.id} area={area}>{details[area.id]}</AreaRow>)}
            </section>
          )}
          {talk.report && words.length > 0 && (
            <section aria-labelledby="words">
              <h2 id="words" className="mb-3 font-display text-[1.75rem] font-extrabold leading-tight">Words to say clearly</h2>
              <UnclearWords talk={talk} words={words} />
            </section>
          )}
          <Next talk={talk} mistakes={mistakes} />
        </div>
      </div>
    </>
  );
}

function InterviewBody({ talk, mistakes, retries, picture }: Body & { retries: Retry[] }) {
  const spoken = talk.turns.filter((t) => t.speaker === "learner");
  const review = talk.report?.interview;
  const main = mainAnswers(talk);
  const areas = readAreas(spoken, mistakes, review && { main, covered: Object.values(review.answers).map((a) => a.covered) });
  const words = unclearWords(spoken);
  const grammar = mistakes.filter((m) => m.kind !== "vocabulary");
  const detail = (id: Area["id"]) => areas.find((a) => a.id === id)?.detail;
  return (
    <>
      {Boolean(review?.fixes.length) && (
        <section aria-labelledby="fixes">
          <h2 id="fixes" className="title">{COUNT[review!.fixes.length]}</h2>
          <Fixes fixes={review!.fixes} />
        </section>
      )}
      {talk.report && (
        <section aria-labelledby="areas">
          <h2 id="areas" className="title">How you did</h2>
          <ul className="mt-5.5 grid grid-cols-2 gap-x-6 gap-y-7 md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
            {areas.map((area) => (
              <li key={area.id} className="border-t-2 border-ink pt-4">
                <LevelBars level={area.level} />
                <h3 className="mt-3 text-lg font-bold leading-snug"><a href={`#${area.id}`} className="underline decoration-edge decoration-2 underline-offset-4">{area.name}</a></h3>
                <p className="font-bold">{area.level ?? "No result"}</p>
                <p className="text-[0.9375rem] leading-snug text-soft">{area.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap items-start gap-x-10 gap-y-11">
        {review && (
          <section id="answers" aria-labelledby="your-answers" className="min-w-0 flex-[1.4_1_min(100%,31rem)] scroll-mt-4">
            <h2 id="your-answers" className="title">Your answers</h2>
            <QuestionReviews talk={talk} review={review} retries={retries} />
          </section>
        )}
        <div className="grid min-w-0 flex-[1_1_20rem] grid-cols-[minmax(0,1fr)] gap-7">
          {talk.report && (
            <section id="confidence" aria-labelledby="voice" className="scroll-mt-4">
              <h2 id="voice" className="title mb-5">Counted from your voice</h2>
              <VoiceTable checks={confidenceChecks(spoken, main)} />
            </section>
          )}
          <Next talk={talk} mistakes={mistakes} />
        </div>
      </div>
      <section aria-labelledby="more">
        <h2 id="more" className="title mb-5">Open what you want to study</h2>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
          {talk.report && (
            <>
              <Part id="grammar" title="Grammar and sentences" aside={detail("grammar")}>
                <MistakeGroups mistakes={grammar} none="No grammar mistakes were found in this interview." />
              </Part>
              <Part id="vocabulary" title="Vocabulary" aside={detail("vocabulary")}>
                <WordsToSwap talk={talk} mistakes={mistakes.filter((m) => m.kind === "vocabulary")} none="No wrong words were found in this interview." />
              </Part>
              <Part id="pronunciation" title="Pronunciation" aside={detail("pronunciation")}>
                <div className="grid max-w-3xl gap-4">
                  {words.length > 0 && <UnclearWords talk={talk} words={words} />}
                  <SoundNote talk={talk} spoken={spoken} words={words} />
                </div>
              </Part>
            </>
          )}
          <Part id="conversation" title="The whole interview" aside={mistakes.length ? "With mistakes marked" : undefined}>
            <div className="max-w-4xl"><Chat talk={talk} turns={talk.turns} mistakes={mistakes} picture={picture} /></div>
          </Part>
        </div>
      </section>
    </>
  );
}

/** What to do after reading. The mistakes are ready as puzzles at once. */
function Next({ talk, mistakes }: { talk: Talk; mistakes: Numbered[] }) {
  const puzzles = mistakes.filter(canFix).length;
  const again = talk.plan ? { href: "/interview", text: "New interview" } : { href: "/talk", text: "Talk again" };
  return (
    <section aria-labelledby="next" className="tile bg-friend">
      <h2 id="next" className="font-display text-2xl font-bold leading-tight">{puzzles ? "Your mistakes are now puzzles" : "What next?"}</h2>
      <p className="mb-4 mt-1.5">
        {puzzles
          ? `${puzzles === 1 ? "One short puzzle is" : `${puzzles} short puzzles are`} ready, made from your own sentences.`
          : "The more you speak, the easier it gets."}
      </p>
      <div className="flex flex-wrap gap-2.5">
        {puzzles > 0 && <Link href={`/puzzles?talk=${talk.id}`} className="btn min-h-11 rounded-[0.75rem] bg-ink px-4.5">Practise them<Icon name="arrow" size={18} /></Link>}
        <Link href={again.href} className="btn-quiet bg-friend-mid shadow-none">{again.text}</Link>
        <Link href="/reports" className="btn-quiet bg-friend-mid shadow-none">All my reports</Link>
      </div>
    </section>
  );
}
