import Link from "next/link";
import { Logo } from "../look/logo";

const LISTS = [
  {
    title: "Practise",
    links: [
      { href: "/talk", name: "Everyday talk" },
      { href: "/interview", name: "Mock interviews" },
      { href: "/rounds", name: "Three rounds" },
      { href: "/puzzles", name: "Puzzles" },
    ],
  },
  {
    title: "Prepare",
    links: [
      { href: "/stories", name: "My stories" },
      { href: "/questions", name: "Question bank" },
      { href: "/baseline", name: "Starting test" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/privacy", name: "Privacy and terms" },
      { href: "/#reports", name: "How reports work" },
      { href: "/sign-in", name: "Sign in" },
    ],
  },
];

/** For visitors: every part of the app. */
export const SiteFooter = () => (
  <footer className="bg-ink text-white">
    <div className="wrap flex flex-wrap justify-between gap-10 pb-10 pt-14">
      <div className="max-w-85">
        <Logo href="/" dark />
        <p className="mt-3 text-pale">Talk in interviews like you talk to friends. For students and professionals, 18 and above.</p>
      </div>
      {LISTS.map(({ title, links }) => (
        <div key={title}>
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <ul className="mt-2.5">
            {links.map(({ href, name }) => (
              <li key={href}>
                <Link href={href} className="inline-flex min-h-9 items-center text-pale hover:text-white focus-visible:outline-white">{name}</Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  </footer>
);

/** For learners. It leaves room for the menu at the bottom of a phone. */
export const PracticeFooter = () => (
  <footer className="border-t border-line bg-white">
    <div className="wrap pb-24 pt-3 lg:pb-4">
      <Link href="/privacy" className="inline-flex min-h-11 items-center text-soft underline underline-offset-4">Privacy and terms</Link>
    </div>
  </footer>
);
