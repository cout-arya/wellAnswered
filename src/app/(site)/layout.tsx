import type { ReactNode } from "react";
import { Content, SkipLink } from "@/components/shell/content";
import { SiteFooter } from "@/components/shell/footer";
import { SiteHeader } from "@/components/shell/header";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <Content>{children}</Content>
      <SiteFooter />
    </>
  );
}
