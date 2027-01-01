"use client";

import { useEffect, useRef, useState } from "react";
import { readAnswer } from "../baseline/answer-store";
import { Icon } from "../look/icon";
import { voiceSound } from "../voice-sound";

type State = "idle" | "playing" | "failed";

function usePlayer() {
  const [state, setState] = useState<State>("idle");
  const player = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => player.current?.pause(), []);

  function play(audio: HTMLAudioElement, done = () => {}) {
    player.current?.pause();
    player.current = audio;
    const finish = (next: State) => () => {
      done();
      setState(next);
    };
    audio.onended = finish("idle");
    audio.onpause = finish("idle");
    audio.onerror = finish("failed");
    setState("playing");
    audio.play().catch(() => {});
  }
  return { state, play, stop: () => player.current?.pause() };
}

const LOOK = "btn-quiet";

/** Plays something the app says. `label` tells screen readers what it is. */
export function HearButton({ src, label, className = LOOK, children = "Hear it" }: { src: string; label?: string; className?: string; children?: string }) {
  const { state, play, stop } = usePlayer();
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={label && state !== "playing" ? `${children}: ${label}` : undefined}
        onClick={() => (state === "playing" ? stop() : play(voiceSound(src)))}
      >
        <Icon name={state === "playing" ? "stop" : "speaker"} size={18} />
        {state === "playing" ? "Stop" : children}
      </button>
      {state === "failed" && <span role="alert" className="font-bold">The voice could not be played. Try again.</span>}
    </>
  );
}

/** Plays the learner's own answer. Shown only on the device that recorded it. */
export function HearMyself({ turnId, className = LOOK }: { turnId: string; className?: string }) {
  const [mine, setMine] = useState<Blob | null>(null);
  const { state, play, stop } = usePlayer();
  useEffect(() => {
    let active = true;
    void readAnswer(turnId).then((found) => active && setMine(found ?? null));
    return () => {
      active = false;
    };
  }, [turnId]);
  if (!mine) return null;
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (state === "playing") return stop();
        const url = URL.createObjectURL(mine);
        play(new Audio(url), () => URL.revokeObjectURL(url));
      }}
    >
      <Icon name={state === "playing" ? "stop" : "play"} size={18} />
      {state === "playing" ? "Stop" : "Hear myself"}
    </button>
  );
}
