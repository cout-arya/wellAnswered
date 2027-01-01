"use client";

import { useEffect, useRef, useState } from "react";
import type { Lesson } from "@/lib/talk/report";
import { voiceUrl } from "@/lib/talk/voice";
import { Icon } from "../look/icon";
import { voiceSound } from "../voice-sound";

const SMALL = "press inline-flex min-h-11 items-center rounded-[0.75rem] bg-white/12 px-4 font-bold disabled:opacity-45 focus-visible:outline-white";

/** The mentor explains the report aloud, one part at a time. The words stay short until they are wanted. */
export function Mentor({ id, name, parts }: { id: string; name: string; parts: Lesson["parts"] }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [heard, setHeard] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  /** The part that `player` holds, so that a pause can be continued. */
  const loaded = useRef(-1);

  useEffect(
    () => () => {
      player.current?.pause();
      setPlaying(false);
    },
    [],
  );

  const source = (part: number) => voiceUrl("lesson", `${id}.${part}`);

  function play(part: number) {
    setOpen(true);
    setFailed(false);
    setAt(part);
    setPlaying(true);
    if (loaded.current !== part) {
      player.current?.pause();
      setHeard(0);
      const audio = voiceSound(source(part));
      player.current = audio;
      loaded.current = part;
      audio.ontimeupdate = () => player.current === audio && audio.duration > 0 && setHeard(audio.currentTime / audio.duration);
      audio.onended = () => {
        loaded.current = -1;
        setHeard(0);
        if (part + 1 < parts.length) play(part + 1);
        else {
          setPlaying(false);
          setAt(0);
        }
      };
      audio.onerror = () => {
        if (player.current !== audio) return;
        loaded.current = -1;
        setPlaying(false);
        setFailed(true);
      };
      // Gets the next part ready, so there is no gap between them.
      if (part + 1 < parts.length) void fetch(source(part + 1)).catch(() => {});
    }
    player.current!.play().catch(() => setPlaying(false));
  }

  function pause() {
    player.current?.pause();
    setPlaying(false);
  }

  /** Moves to another part, and keeps talking only if the mentor already was. */
  function go(part: number) {
    if (playing) return play(part);
    player.current?.pause();
    loaded.current = -1;
    setHeard(0);
    setAt(part);
  }

  return (
    <section aria-labelledby="mentor" className="tile bg-ink text-white">
      <h2 id="mentor" className="font-display text-2xl font-bold leading-tight">A lesson from {name}, your AI mentor</h2>
      <div className="mt-4 flex items-center gap-4">
        <button
          type="button"
          aria-label={playing ? "Pause" : at || heard ? "Continue" : `Listen to ${name}`}
          className="press grid size-[3.875rem] shrink-0 place-items-center rounded-full bg-friend text-ink focus-visible:outline-white"
          onClick={() => (playing ? pause() : play(at))}
        >
          <Icon name={playing ? "pause" : "play"} size={26} />
        </button>
        <div className="min-w-0 grow">
          <div aria-hidden className="flex gap-1.5">
            {parts.map((part, i) => (
              <span key={part.title} className="h-2 grow overflow-hidden rounded-full bg-white/20">
                <span className="block h-full rounded-full bg-friend" style={{ width: `${i < at ? 100 : i === at ? heard * 100 : 0}%` }} />
              </span>
            ))}
          </div>
          <p className="mt-2 text-[0.9375rem] leading-snug text-pale" data-testid="mentor-part">Part {at + 1} of {parts.length}: {parts[at].title}</p>
        </div>
      </div>
      <p className={`mt-4 ${open ? "min-h-24 text-lg" : "line-clamp-2"}`} data-testid="mentor-text">{parts[at].text}</p>
      {failed && <p role="alert" className="mt-3 font-bold">The voice could not be played. You can read the lesson here, or try again.</p>}
      <div className="mt-4 flex flex-wrap gap-2.5">
        {open ? (
          <>
            <button type="button" className={SMALL} onClick={() => go(at - 1)} disabled={at === 0}>Back</button>
            <button type="button" className={SMALL} onClick={() => go(at + 1)} disabled={at === parts.length - 1}>Next</button>
            <button
              type="button"
              className={SMALL}
              onClick={() => {
                pause();
                setOpen(false);
              }}
            >
              Close
            </button>
          </>
        ) : (
          <button type="button" className={SMALL} onClick={() => setOpen(true)}>Read the lesson</button>
        )}
      </div>
    </section>
  );
}
