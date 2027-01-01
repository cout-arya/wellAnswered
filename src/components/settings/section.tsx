import type { ReactNode } from "react";

/** One group of settings. The links at the side lead to its `id`. */
export const Section = ({ id, title, blue = false, children }: { id: string; title: string; blue?: boolean; children: ReactNode }) => (
  <section id={id} aria-labelledby={`${id}-title`} className={`tile pb-3 sm:pb-4 ${blue ? "bg-interview-soft" : "tile-white"}`}>
    <h2 id={`${id}-title`} className="mb-3.5 font-display text-[1.75rem] font-extrabold leading-tight">{title}</h2>
    {children}
  </section>
);

/** One setting: what it is, what it does, and the control that changes it. */
export const Row = ({ title, hint, small = false, children }: {
  title: string;
  hint: ReactNode;
  /** The control is small enough to stay beside the words on a phone. */
  small?: boolean;
  children?: ReactNode;
}) => (
  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-ink/12 py-4">
    <div className={`min-w-0 ${small ? "flex-[1_1_9rem]" : "flex-[1_1_16rem]"}`}>
      <h3 className="font-bold leading-snug">{title}</h3>
      <p className="mt-0.5 max-w-[56ch] text-[0.9375rem] leading-snug text-soft">{hint}</p>
    </div>
    {children}
  </div>
);
