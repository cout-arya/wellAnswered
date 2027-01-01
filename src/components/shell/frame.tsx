import type { ReactNode } from "react";
import { PracticeFooter } from "./footer";
import { PracticeHeader } from "./header";

/** The menu above a page for learners, and the line below it. */
export const Frame = ({ children }: { children: ReactNode }) => (
  <>
    <PracticeHeader />
    {children}
    <PracticeFooter />
  </>
);
