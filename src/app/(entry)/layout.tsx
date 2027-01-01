import type { ReactNode } from "react";
import { RememberZone } from "@/components/remember-zone";

/** Pages before the practice begins. They have no menu, so nothing leads away from them. */
export default function EntryLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <RememberZone />
    </>
  );
}
