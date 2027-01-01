import type { ReactNode } from "react";

/** The first stop of the keyboard. */
export const SkipLink = () => <a href="#content" className="btn skip bg-ink">Skip to the page</a>;

/** What is between the menu and the footer. It fills the screen, so the footer does not jump while a page loads. */
export const Content = ({ children }: { children: ReactNode }) => (
  <div id="content" tabIndex={-1} className="grid min-h-svh grid-cols-[minmax(0,1fr)] outline-none">{children}</div>
);
