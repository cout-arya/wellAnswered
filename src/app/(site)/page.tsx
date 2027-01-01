import Link from "next/link";
import type { ReactNode } from "react";
import { Band } from "@/components/look/band";
import { Room, SameTable } from "@/components/look/drawings";
import { Icon } from "@/components/look/icon";
import { Photo } from "@/components/look/photo";
import { INTERVIEWERS } from "@/lib/interview/plan";
import { TOPICS } from "@/lib/talk/topics";

const WHO = [
  {
    says: "“English itself makes me nervous.”",
    text: "Begin with a friend. Nobody corrects you while you speak, and a topic is always ready.",
    look: "bg-friend-soft",
    place: "",
  },
  {
    says: "“I speak fine with friends, but I freeze in interviews.”",
    text: "Meet a friendly, a strict and a technical interviewer until the chair feels normal.",
    look: "bg-interview-soft",
    place: "lg:ml-28",
  },
  {
    says: "“I know my work, but I can’t explain it in English.”",
    text: "Answer questions about your own projects, hear a stronger version, and try again.",
    look: "bg-sun",
    place: "lg:ml-56",
  },
];

const FIXES = [
  {
    title: "Say when it happened", seen: "3 times", look: "bg-friend-soft", number: "text-esh",
    said: "I am working there last summer.",
    better: "I worked there last summer.",
  },
  {
    title: "Finish with the result", seen: "Question 2", look: "bg-interview-soft", number: "text-ess",
    said: "Paying took one step after that, so yeah, that is it.",
    better: "We changed the cart screen, and after that, paying took one step.",
  },
  {
    title: "Use one small word", seen: "2 times", look: "bg-mist", number: "",
    said: "I have done course in Java.",
    better: "I have done a course in Java.",
  },
];

const QUESTIONS = [
  { ask: "Will it correct me while I speak?", answer: "No. You finish what you want to say. Your mistakes wait for you in the report." },
  { ask: "Is my Indian accent a problem?", answer: "No. Your words are checked against Indian English, so a normal Indian accent is not marked as wrong." },
  { ask: "Do I need a camera?", answer: "No. You see the interviewer, and nobody sees you. The app never uses your camera." },
  { ask: "Are the people real?", answer: "No. Your friends, interviewers and mentor are AI, so you can be as slow or as nervous as you like." },
  { ask: "Where do my recordings go?", answer: "They stay in the browser you used. The app keeps your words and scores, not your voice." },
];

const BUBBLE = "bg-white px-4 py-3 font-display text-[clamp(1.0625rem,2vw,1.5rem)] font-bold leading-tight sm:px-5";

/** A fact that only the learner knows. */
const Gap = ({ children }: { children: ReactNode }) => (
  <span className="whitespace-nowrap rounded-[0.5625rem] bg-sun px-2.5 py-px shadow-[inset_0_0_0_2px_#c98a1b]">{children}</span>
);

export default function Home() {
  return (
    <main>
      <section className="overflow-hidden bg-[linear-gradient(90deg,var(--color-friend)_50%,var(--color-interview)_50%)]">
        <div className="wrap pt-[clamp(2.25rem,5vw,4rem)] text-center">
          <h1 className="mx-auto max-w-[8.5em] font-display text-[clamp(2.5rem,6.6vw,5.5rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">
            Talk in interviews like you talk to friends
          </h1>
          <p className="mx-auto mt-5 max-w-[46ch] text-[clamp(1.125rem,1.7vw,1.375rem)] font-semibold leading-snug">
            Practise spoken English with an AI friend. Then meet an AI interviewer at the same table, and stay just as calm.
          </p>
          <div className="relative z-1 mx-auto mt-[clamp(1.25rem,2.5vw,2.125rem)] flex max-w-235 items-end justify-between gap-3.5 text-left">
            <p className={`${BUBBLE} rounded-[1.25rem_1.25rem_1.25rem_0.25rem]`}><span className="sr-only">A friend says: </span>So, what&rsquo;s new?</p>
            <p className={`${BUBBLE} rounded-[1.25rem_1.25rem_0.25rem_1.25rem]`}><span className="sr-only">An interviewer says: </span>So, tell me about yourself.</p>
          </div>
        </div>
        <div className="-mt-3.5"><Room /></div>
      </section>

      <Band id="talk" tone="dark" className="grid gap-6 pb-14 pt-8 lg:grid-cols-2">
        <section aria-labelledby="friend" className="tile flex flex-col gap-4.5 bg-friend text-ink">
          <div>
            <h2 id="friend" className="font-display text-[clamp(1.75rem,7.4vw,2rem)] font-extrabold leading-tight">Sit with a friend</h2>
            <p className="mt-2 text-[1.1875rem] leading-normal">
              Anu and Dev ask about your day, your food and your weekend. When you are stuck, they give you two ways to begin.
            </p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {TOPICS.map((topic) => <li key={topic.id} className="chip bg-friend-mid">{topic.name}</li>)}
          </ul>
          <p className="mt-auto pt-1.5"><Link href="/start" className="btn bg-ink">Start talking <Icon name="arrow" /></Link></p>
        </section>
        <section aria-labelledby="interviewer" className="tile flex flex-col gap-4.5 bg-live text-ink">
          <div>
            <h2 id="interviewer" className="font-display text-[clamp(1.75rem,7.4vw,2rem)] font-extrabold leading-tight">Sit with an interviewer</h2>
            <p className="mt-2 text-[1.1875rem] leading-normal">
              A spoken interview on a video call, about your own resume. They listen, follow up and never rush you.
            </p>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-3">
            {INTERVIEWERS.map(({ id, name }) => (
              <li key={id} className="flex items-center gap-2.5 font-bold"><Photo who={id} className="size-13 rounded-2xl" />{name}</li>
            ))}
          </ul>
          <p className="mt-auto pt-1.5"><Link href="/interview" className="btn bg-ink">Meet an interviewer <Icon name="arrow" /></Link></p>
        </section>
      </Band>

      <Band className="py-[clamp(4rem,8vw,7rem)]">
        <h2 className="title max-w-[21ch] text-[clamp(2rem,4.2vw,3.5rem)]">For people who know more than they can say</h2>
        <ul className="mt-11 grid gap-x-9 gap-y-7">
          {WHO.map(({ says, text, look, place }) => (
            <li key={says} className={`flex flex-wrap items-center gap-x-9 gap-y-3.5 ${place}`}>
              <h3 className={`max-w-118 flex-[1_1_20rem] rounded-[1.625rem_1.625rem_1.625rem_0.3125rem] px-7 py-5.5 font-display text-[clamp(1.3125rem,2.1vw,1.6875rem)] font-bold leading-tight ${look}`}>
                {says}
              </h3>
              <p className="max-w-100 flex-[1_1_17.5rem] text-[1.1875rem] leading-normal">{text}</p>
            </li>
          ))}
        </ul>
      </Band>

      <Band id="interviews" tone="interview" className="flex flex-wrap items-center gap-12 py-[clamp(3.5rem,7vw,6rem)]">
        <div className="min-w-0 flex-[1.35_1_20rem] overflow-hidden rounded-[1.875rem] bg-ink text-white sm:flex-[1.35_1_30rem]">
          <div className="relative aspect-16/11 overflow-hidden">
            <Photo who="nisha" alt="Nisha, an AI interviewer with short hair and round glasses" className="size-full object-[50%_30%]!" />
            <p className="absolute bottom-4 left-4 rounded-[0.6875rem] bg-ink px-3.5 py-1.5"><strong>Nisha</strong>, friendly HR</p>
          </div>
          <div className="px-6 pb-6 pt-5.5">
            <p className="font-display text-[clamp(1.3125rem,2.2vw,1.75rem)] font-bold leading-tight">&ldquo;Tell me about a project you are proud of.&rdquo;</p>
            <p className="mt-2 text-pale">Your turn. Most good answers take 60 to 90 seconds.</p>
          </div>
        </div>
        <div className="flex-[1_1_20rem]">
          <h2 className="title">Three interviewers, three moods</h2>
          <ul className="mt-6.5 grid gap-5">
            {INTERVIEWERS.map(({ id, name, role, hint }) => (
              <li key={id} className="flex items-center gap-4">
                <Photo who={id} className="size-21 rounded-[1.375rem]" />
                <div>
                  <h3 className="font-display text-[1.375rem] font-bold leading-tight">{name}, {role.toLowerCase().replace("hr", "HR")}</h3>
                  <p className="mt-1">{hint}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6.5 font-bold">No camera on your side. Only the interviewer is shown.</p>
        </div>
      </Band>

      <Band id="reports" className="flex flex-wrap items-start gap-x-14 gap-y-9 py-[clamp(4rem,8vw,7rem)]">
        <div className="flex-[1_1_20rem]">
          <h2 className="title">Know the three things to change first</h2>
          <p className="mt-4 text-[1.1875rem] leading-normal text-soft">
            Your report opens short. Every mistake, every long pause and every unclear word is there when you want it.
          </p>
          <p className="mt-3.5 text-[1.1875rem] leading-normal text-soft">
            Then your mistakes become small puzzles. They come back until they are easy for you.
          </p>
        </div>
        <figure className="min-w-0 flex-[1.5_1_20rem] sm:flex-[1.5_1_30rem]">
          <figcaption className="mb-3 font-bold text-soft">From an example report</figcaption>
          <ol className="grid gap-3.5">
            {FIXES.map(({ title, seen, said, better, look, number }, i) => (
              <li key={title} className={`flex gap-x-5 rounded-lg px-6.5 py-6 ${look}`}>
                <span aria-hidden className={`w-8 shrink-0 font-display text-[2.875rem] font-extrabold leading-none ${number}`}>{i + 1}</span>
                <div className="min-w-0 grow">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3.5">
                    <h3 className="font-display text-2xl font-bold leading-tight">{title}</h3>
                    <span className="text-[0.9375rem] font-bold text-soft">{seen}</span>
                  </div>
                  <p className="mt-2">You said: {said}</p>
                  <p className="mt-0.5 text-[1.1875rem] font-extrabold leading-snug">Say: {better}</p>
                </div>
              </li>
            ))}
          </ol>
        </figure>
      </Band>

      <Band tone="warm" className="flex flex-wrap items-center gap-12 py-[clamp(3.5rem,7vw,5.75rem)]">
        <div className="flex-[1_1_20rem]">
          <h2 className="title">Only true answers</h2>
          <p className="mt-4 max-w-[44ch] text-[1.1875rem] leading-normal">
            A stronger answer uses only what you said, your resume and your own stories. Where a fact is missing, you see a gap to fill. You can say every word honestly.
          </p>
        </div>
        <figure className="min-w-0 flex-[1.3_1_20rem] rounded-[1.75rem] bg-white p-[clamp(1.5rem,3vw,2.375rem)] sm:flex-[1.3_1_28rem]">
          <figcaption className="font-bold text-soft">A stronger version of your answer</figcaption>
          <blockquote className="mt-3 text-pretty font-display text-[clamp(1.3125rem,2.1vw,1.6875rem)] font-semibold leading-normal">
            &ldquo;I built the cart and payment screens for our college fest app. The hardest part was <Gap>what was hard?</Gap> so I
            tested it with <Gap>how many?</Gap> friends before the event.&rdquo;
          </blockquote>
        </figure>
      </Band>

      <Band id="questions" className="flex flex-wrap gap-x-12 gap-y-8 py-[clamp(4rem,8vw,6.5rem)]">
        <h2 className="title flex-[1_1_18rem]">Before you sit down</h2>
        <div className="min-w-0 flex-[2_1_20rem] sm:flex-[2_1_30rem]">
          {QUESTIONS.map(({ ask, answer }, i) => (
            <details key={ask} open={i < 2} className="part border-t border-line py-1.5">
              <summary className="flex min-h-15 items-center justify-between gap-4 font-display text-[1.3125rem] font-bold leading-tight">
                {ask}
                <Icon name="plus" size={22} className="part-sign" />
              </summary>
              <p className="max-w-[58ch] pb-5 text-[1.1875rem] leading-normal text-soft">{answer}</p>
            </details>
          ))}
        </div>
      </Band>

      <section className="bg-[linear-gradient(90deg,var(--color-friend)_50%,var(--color-interview)_50%)]">
        <div className="wrap pt-16 text-center sm:pt-18">
          <h2 className="font-display text-[clamp(2.25rem,5.2vw,4.25rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">There is a chair for you</h2>
          <p className="mt-6.5"><Link href="/start" className="btn bg-ink">Start practising</Link></p>
          <SameTable className="mx-auto mt-4.5 max-w-140" />
        </div>
      </section>
    </main>
  );
}
