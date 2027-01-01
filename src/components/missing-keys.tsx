/** Says which services still need a key. */
export const MissingKeys = ({ names }: { names: string[] }) =>
  names.length > 0 && (
    <p className="max-w-[75ch] rounded-lg bg-sun px-5.5 py-4">
      <strong>Not connected yet: {new Intl.ListFormat("en").format(names)}.</strong>{" "}
      Add the missing keys to <code>.env.local</code>, then restart the app.
    </p>
  );
