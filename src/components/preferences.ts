"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Choices that stay in this browser. The first value of each is used until the learner changes it. */
const CHOICES = {
  /** The words of an interviewer, as text. */
  captions: ["on", "off"],
} as const;

export type Preference = keyof typeof CHOICES;
type Value<K extends Preference> = (typeof CHOICES)[K][number];

const keyOf = (name: Preference) => `wellanswered-${name}`;
const CHANGED = "wellanswered-choice";

export function readPreference<K extends Preference>(name: K): Value<K> {
  const all: readonly string[] = CHOICES[name];
  try {
    const saved = localStorage.getItem(keyOf(name));
    return (saved && all.includes(saved) ? saved : all[0]) as Value<K>;
  } catch {
    // Private windows may refuse to remember anything.
    return all[0] as Value<K>;
  }
}

export function savePreference<K extends Preference>(name: K, value: Value<K>) {
  try {
    localStorage.setItem(keyOf(name), value);
  } catch {
    // The first value stays.
  }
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
