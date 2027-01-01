"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Choices that stay in this browser. The first value of each is used until the learner changes it. */
const CHOICES = {
  /** The words of an interviewer, as text. */
  captions: ["on", "off"],
  /** Opens the microphone when it is the learner's turn. */
  listen: ["on", "off"],
  /** How fast friends, interviewers and the mentor speak. */
  speed: ["normal", "slower", "faster"],
  text: ["normal", "large", "largest"],
  movement: ["all", "less"],
} as const;

export type Preference = keyof typeof CHOICES;
export type Value<K extends Preference> = (typeof CHOICES)[K][number];

const keyOf = (name: Preference) => `wellanswered-${name}`;
const CHANGED = "wellanswered-choice";
/** Holds the choices until the page closes, in case the browser refuses to. */
const now = new Map<Preference, string>();

export function readPreference<K extends Preference>(name: K): Value<K> {
  const all: readonly string[] = CHOICES[name];
  let saved = now.get(name);
  try {
    saved ??= localStorage.getItem(keyOf(name)) ?? undefined;
  } catch {
    // Private windows may refuse to remember anything.
  }
  return (saved && all.includes(saved) ? saved : all[0]) as Value<K>;
}

export function savePreference<K extends Preference>(name: K, value: Value<K>) {
  now.set(name, value);
  try {
    localStorage.setItem(keyOf(name), value);
  } catch {
    // The choice still works until the page closes.
  }
  // The styles look at these. On the next visit, `SavedLook` sets them again.
  if (name === "text" || name === "movement") document.documentElement.dataset[name] = value;
  window.dispatchEvent(new Event(CHANGED));
}

function onChange(update: () => void) {
  window.addEventListener(CHANGED, update);
  return () => window.removeEventListener(CHANGED, update);
}

/** A choice and a way to change it. Every part of the page that uses it follows at once. */
export function usePreference<K extends Preference>(name: K) {
  const value = useSyncExternalStore(onChange, () => readPreference(name), () => CHOICES[name][0] as Value<K>);
  return [value, useCallback((next: Value<K>) => savePreference(name, next), [name])] as const;
}

/** Whether moving parts should rest, by the choice in Settings or that of the whole device. */
export const wantsLessMovement = () =>
  readPreference("movement") === "less" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
