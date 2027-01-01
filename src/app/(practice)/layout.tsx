import type { ReactNode } from "react";
import { RememberZone } from "@/components/remember-zone";
import { Frame } from "@/components/shell/frame";

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Frame>{children}</Frame>
      <RememberZone />
    </>
  );
}
