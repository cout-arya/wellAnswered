import type { ReactNode } from "react";
import { SiteFooter } from "@/components/shell/footer";
import { SiteHeader } from "@/components/shell/header";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}
