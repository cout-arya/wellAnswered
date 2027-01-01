import type { ReactNode } from "react";
import { Band } from "../look/band";
import { Cafe } from "../look/drawings";

/** A page that is only a message: what went wrong, and where to go now. */
export const Message = ({ title, actions, children }: { title: string; actions: ReactNode; children: ReactNode }) => (
  <main className="grow bg-friend">
    <Band tone="friend" className="grid items-center gap-x-14 gap-y-10 py-[clamp(2.5rem,7vw,6rem)] lg:grid-cols-2">
      <div>
        <h1 className="max-w-[14ch] font-display text-[clamp(2.5rem,5.4vw,4.25rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">{title}</h1>
        <p className="mt-4 max-w-[46ch] text-[1.1875rem] leading-normal">{children}</p>
        <div className="mt-7 flex flex-wrap gap-3">{actions}</div>
      </div>
      <div className="overflow-hidden rounded-lg"><Cafe who="anu" calm className="aspect-2/1 h-auto" /></div>
    </Band>
  </main>
);
