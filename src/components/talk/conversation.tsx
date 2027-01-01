"use client";

import Link from "next/link";
import { useTransition, type ReactNode } from "react";
import { endTalk } from "@/app/talk-actions";
import { showLength } from "@/lib/talk/show";
import type { TalkTurn } from "@/lib/talk/topics";
import { Icon } from "../look/icon";
import { Logo } from "../look/logo";
import { Bar } from "../quests/bar";
import { Lines } from "./lines";
import { SoundMeter } from "./sound-meter";
import { useSpokenTurns, type Phase } from "./use-spoken-turns";

/** A good length for one talk, and the first quest of every day. */
const AIM_MS = 3 * 60_000;

const BIG = "min-h-18 flex-1 whitespace-nowrap rounded-[1.375rem]";

/** A talk with a friend, in their cafe. `scene` is the drawing of it. */
export function Conversation({ id, topic, partner, saved, scene }: {
  id: string;
  topic: string;
  partner: string;
  saved: TalkTurn[];
  scene: ReactNode;
}) {
  const talk = useSpokenTurns({ id, saved });
  const { turns, line, phase, help, over, auto, error, sendAgain } = talk;
  const [ending, startEnding] = useTransition();
  const hasSpoken = turns.some((t) => t.speaker === "learner");
  const spokenMs = turns.reduce((sum, t) => sum + (t.speaker === "learner" ? t.speechMs : 0), 0);

  function end() {
    talk.halt();
    startEnding(async () => {
      await endTalk(id);
    });
  }

  const status: Record<Phase, string> = {
    partner: `${partner} is talking`,
    listening: "Your turn. I’m listening.",
    sending: `${partner} is thinking`,
    ready: over ? "That was a good talk" : "Press Speak when you are ready",
  };
  const tip: Record<Phase, string> = {
    partner: auto ? "Your microphone opens when they finish." : "Listen first, then press Speak.",
    listening: auto ? `Speak in your own way. Stop for a few seconds, and ${partner} will answer.` : "Speak in your own way, then press I’m done.",
    sending: "One moment.",
    ready: over ? "Your report shows what went well and what to change first." : "Take your time. Short answers are fine too.",
  };

  return (
    <div className="flex min-h-svh flex-col bg-friend">
      <header className="flex items-center justify-between gap-x-7 gap-y-3 px-[clamp(1rem,2.2vw,2rem)] py-3.5">
        <Logo href="/today" boxed />
        <div className="hidden max-w-105 flex-1 sm:block">
          <p className="mb-1.5 flex justify-between gap-4 font-bold">
            <span data-testid="spoken">{spokenMs > 0 ? `You have spoken for ${showLength(spokenMs)}` : "Aim to speak for 3 minutes"}</span>
            <span aria-hidden>3 min</span>
          </p>
          <Bar done={spokenMs} target={AIM_MS} label="Your speaking time in this talk" tone="ink" track="bg-[#ffc4af]" />
        </div>
        {hasSpoken ? (
          <button type="button" className="btn-quiet shrink-0 bg-[#ffc4af] shadow-none" onClick={end} disabled={ending || phase === "sending"}>
            {ending ? "Opening your report" : "End the talk"}
          </button>
        ) : (
          <Link href="/talk" className="btn-quiet shrink-0 bg-[#ffc4af] shadow-none">Change topic</Link>
        )}
      </header>

      <main aria-label={`Talk with ${partner}`} className="flex flex-1 flex-col">
        <section aria-label={`${partner} is at the table with you`} className="relative flex flex-1 flex-col overflow-hidden sm:min-h-100">
          <div className="contents sm:absolute sm:inset-0 sm:mx-auto sm:block sm:aspect-960/470 sm:h-full sm:max-w-full">
            <div className="z-1 mx-4.5 rounded-[1.875rem_1.875rem_1.875rem_0.375rem] bg-white px-[clamp(1.25rem,2.4vw,2.125rem)] py-[clamp(1.125rem,2vw,1.75rem)] sm:absolute sm:left-[44%] sm:top-6 sm:mx-0 sm:w-max sm:max-w-[min(35rem,53vw)]">
              <h1 className="font-bold">{partner}, about: {topic}</h1>
              <p data-testid="partner-line" className="mt-1 text-balance font-display text-[clamp(1.5rem,2.6vw,2.375rem)] font-extrabold leading-[1.12]">{line.text}</p>
            </div>
            <div className="relative left-[54%] mt-auto h-68 w-165 -translate-x-1/2 pt-2 sm:static sm:h-full sm:w-full sm:translate-x-0 sm:pt-0 [&>svg]:h-full">{scene}</div>
          </div>
        </section>

        <section aria-label="Your turn" className="rounded-t-[1.625rem] bg-white px-[clamp(1.125rem,3vw,2.75rem)] pb-7 pt-6.5 sm:rounded-t-[2.125rem]">
          <div className="flex flex-wrap items-center gap-x-11 gap-y-5.5">
            <div className="min-w-0 basis-full lg:flex-[1_1_18rem]">
              <p role="status" className="font-display text-[1.6875rem] font-bold leading-tight">{status[phase]}</p>
              {phase === "listening" && <SoundMeter className="mb-2 mt-2.5 h-13 text-[#e2653f]" />}
              <p className="mt-1.5">{tip[phase]}</p>
              {spokenMs > 0 && <p className="mt-1 font-bold sm:hidden">{showLength(spokenMs)} of 3 min spoken</p>}
              {error && <p role="alert" className="mt-3 rounded-md bg-sun px-4 py-3 font-bold">{error}</p>}
            </div>

            <div className="order-3 min-w-0 basis-full lg:order-2 lg:flex-[1_1_20rem]">
              {!over && line.starters.length > 0 && (
                help ? (
                  <div data-testid="help" className="mb-3.5 rounded-[1.375rem] bg-friend-soft pb-4.5 pl-5 pr-3 pt-2">
                    <div className="flex items-center justify-between">
                      <p className="font-bold">You could begin with</p>
                      <button type="button" aria-label="Hide the help" className="grid size-11 place-items-center" onClick={talk.hideHelp}><Icon name="close" size={18} /></button>
                    </div>
                    <ul className="flex flex-wrap gap-2">
                      {line.starters.map((starter) => <li key={starter} className="rounded-[0.875rem] bg-white px-4 py-2.5 font-bold leading-snug">{starter}</li>)}
                    </ul>
                  </div>
                ) : (
                  phase !== "sending" && <button type="button" className="btn-quiet mb-3.5" onClick={talk.askForHelp}><Icon name="help" />Help me start</button>
                )
              )}
              <label className="flex cursor-pointer items-start gap-3 leading-snug">
                <input type="checkbox" checked={auto} onChange={(e) => talk.changeAuto(e.target.checked)} className="mt-px size-5.5 shrink-0 accent-ess" />
                <span>Keep the talk going by itself. The microphone opens after {partner} speaks.</span>
              </label>
            </div>

            <div className="order-2 flex basis-full gap-3.5 lg:order-3 lg:basis-auto">
              {over ? (
                <button type="button" className={`btn bg-ink text-xl ${BIG}`} onClick={end} disabled={ending}>{ending ? "Opening your report" : "See my report"}</button>
              ) : phase === "listening" ? (
                <button type="button" className={`btn bg-esh px-9 text-xl outline-3 outline-offset-4 outline-[#ffb49b] focus-visible:outline-ink ${BIG}`} onClick={talk.finish}><Icon name="check" size={24} />I&rsquo;m done</button>
              ) : sendAgain ? (
                <button type="button" className={`btn bg-ink ${BIG}`} onClick={sendAgain}>Send it again</button>
              ) : (
                <button type="button" className={`btn bg-ink px-9 text-xl ${BIG}`} onClick={talk.speak} disabled={phase === "sending" || ending}><Icon name="mic" size={24} />Speak</button>
              )}
              {!over && (sendAgain ? (
                <button type="button" className={`btn-quiet ${BIG}`} onClick={talk.speak}>Say it again</button>
              ) : (
                <button type="button" className={`btn-quiet ${BIG}`} onClick={talk.hearAgain} disabled={phase === "sending" || phase === "partner" || ending}><Icon name="speaker" size={22} />Hear it again</button>
              ))}
            </div>
          </div>

          {hasSpoken && (
            <details className="part mt-6 border-t border-line">
              <summary className="flex min-h-14 items-center justify-between gap-4 font-bold">What we said so far<Icon name="plus" className="part-sign" /></summary>
              <Lines turns={turns} partner={partner} />
            </details>
          )}
        </section>
      </main>
    </div>
  );
}
