import Link from "next/link";

/** The sign: one table that is half coral and half blue. */
export const Logo = ({ href, dark = false, boxed = false, large = false }: { href: string; dark?: boolean; boxed?: boolean; large?: boolean }) => (
  <Link
    href={href}
    className={`inline-flex min-h-11 shrink-0 items-center gap-2.5 font-display font-extrabold tracking-[-0.01em] ${large ? "text-[1.3125rem] sm:text-[1.6875rem]" : "text-[1.4375rem]"} ${dark ? "text-white focus-visible:outline-white" : ""}`}
  >
    <svg viewBox="0 0 34 34" aria-hidden className={`size-[1.3em] shrink-0 ${boxed ? "rounded-[0.6875rem] bg-white p-1" : ""}`}>
      <path d="M4 2h13v30H4a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z" className="fill-friend" />
      <path d="M17 2h13a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H17z" className="fill-interview" />
      <path d="M7 15h20v4H7zM10 19h3v7h-3zM21 19h3v7h-3z" className="fill-ink" />
    </svg>
    WellAnswered
  </Link>
);
