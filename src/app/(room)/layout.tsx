import type { ReactNode } from "react";
import { RememberZone } from "@/components/remember-zone";

/**
 * Talks, interviews and rounds. They fill the whole screen while they last, so
 * each page adds the menu itself once there is a report.
 */
export default function RoomLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <RememberZone />
    </>
  );
}
