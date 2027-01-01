"use client";

import { useOptimistic, useTransition } from "react";
import { changeMinutes } from "@/app/profile-actions";
import { usePreference, type Preference, type Value } from "../preferences";
import { Segments } from "../segments";

/** Something that is on or off in this browser. `on` and `off` are its two saved values. */
export function Switch<K extends Preference>({ name, label, on, off }: { name: K; label: string; on: Value<K>; off: Value<K> }) {
  const [value, set] = usePreference(name);
  return <input type="checkbox" role="switch" aria-label={label} className="switch" checked={value === on} onChange={(e) => set(e.target.checked ? on : off)} />;
}

/** One of a few values, kept in this browser. */
export function Choice<K extends Preference>({ name, label, options }: { name: K; label: string; options: readonly { id: Value<K>; name: string }[] }) {
  const [value, set] = usePreference(name);
  return <Segments name={name} legend={label} hidden options={options} chosen={value} onChoose={set} />;
}

const MINUTES = ["10", "20", "30"].map((id) => ({ id, name: `${id} min` }));

/** The practice time for each day, which is part of the goal. */
export function DailyMinutes({ minutes }: { minutes: number }) {
  const [, start] = useTransition();
  const [chosen, choose] = useOptimistic(String(minutes));
  return (
    <Segments
      name="minutes"
      legend="Practice time each day"
      hidden
      options={MINUTES}
      chosen={chosen}
      onChoose={(id) =>
        start(async () => {
          choose(id);
          await changeMinutes(id);
        })
      }
    />
  );
}
