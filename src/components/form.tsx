import type { ReactNode } from "react";

/** A label, an optional hint and a field, with its error beside it. */
export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block font-bold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 max-w-[65ch] text-[0.9375rem] leading-snug text-soft">
          {hint}
        </p>
      )}
      <div className="mt-1.5">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-2 font-bold text-esh">
          {error}
        </p>
      )}
    </div>
  );
}

/** Connects a field to its hint and error for screen readers. */
export const describe = (id: string, hint: boolean, error?: string) => ({
  id,
  name: id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby":
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
});
