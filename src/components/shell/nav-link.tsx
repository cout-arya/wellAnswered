"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Icon, type IconName } from "../look/icon";

type Props = {
  href: string;
  /** Other pages in the same section. */
  also?: string[];
  children: ReactNode;
};

const isHere = (path: string, pages: string[]) => pages.some((page) => path === page || path.startsWith(`${page}/`));

/** A link of the main menu. It marks the page it belongs to. */
export function NavLink(props: Props & { icon: IconName }) {
  // The address is not known while a page with an id in it is being prepared.
  return (
    <Suspense fallback={<MenuLink {...props} here={false} />}>
      <MarkedLink {...props} />
    </Suspense>
  );
}

function MarkedLink(props: Props & { icon: IconName }) {
  return <MenuLink {...props} here={isHere(usePathname(), [props.href, ...(props.also ?? [])])} />;
}

const MenuLink = ({ href, here, icon, children }: Props & { icon: IconName; here: boolean }) => (
  <Link
    href={href}
    aria-current={here ? "page" : undefined}
    className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-md text-xs font-bold focus-visible:-outline-offset-3 lg:min-h-11 lg:flex-row lg:gap-2 lg:px-3.5 lg:text-base lg:focus-visible:outline-offset-2 ${
      here ? "bg-friend-soft" : "lg:hover:bg-mist"
    }`}
  >
    <Icon name={icon} size={20} className="menu-extra" />
    {children}
  </Link>
);

/** Links between the pages of one section. */
export function TabLink(props: Props) {
  return (
    <Suspense fallback={<Tab {...props} here={false} />}>
      <MarkedTab {...props} />
    </Suspense>
  );
}

function MarkedTab(props: Props) {
  return <Tab {...props} here={isHere(usePathname(), [props.href])} />;
}

const Tab = ({ href, here, children }: Props & { here: boolean }) => (
  <Link
    href={href}
    aria-current={here ? "page" : undefined}
    className={`press inline-flex min-h-11 items-center rounded-sm px-4 font-bold ${here ? "bg-ink text-white" : "bg-(--tab)"}`}
  >
    {children}
  </Link>
);

/** The learner's first letter, or a drawn person while it is not known. */
export function ProfileLink(props: { initial?: string }) {
  return (
    <Suspense fallback={<Me {...props} here={false} />}>
      <MarkedMe {...props} />
    </Suspense>
  );
}

const MarkedMe = (props: { initial?: string }) => <Me {...props} here={isHere(usePathname(), ["/profile", "/settings", "/usage", "/welcome"])} />;

const Me = ({ initial, here }: { initial?: string; here: boolean }) => (
  <Link
    href="/profile"
    aria-label="Profile and settings"
    aria-current={here ? "page" : undefined}
    className={`press grid size-11.5 shrink-0 place-items-center rounded-full font-display text-lg font-bold ${here ? "bg-ink text-white" : "bg-interview-soft"}`}
  >
    {initial ?? <Icon name="user" size={22} />}
  </Link>
);
