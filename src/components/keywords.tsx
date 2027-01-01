/** Notes to look at while speaking. They are never sent or saved. */
export const Keywords = ({ disabled }: { disabled: boolean }) => (
  <fieldset disabled={disabled} className="min-w-0">
    <legend className="font-display text-[1.1875rem] font-bold">Three keywords to remember</legend>
    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
      {[1, 2, 3].map((n) => (
        <input
          key={n}
          aria-label={`Keyword ${n}`}
          placeholder={`Keyword ${n}`}
          autoComplete="off"
          maxLength={40}
          className="field not-placeholder-shown:border-transparent not-placeholder-shown:bg-sun not-placeholder-shown:font-display not-placeholder-shown:text-xl not-placeholder-shown:font-bold"
        />
      ))}
    </div>
  </fieldset>
);
