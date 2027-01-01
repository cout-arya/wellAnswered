import type { Metadata } from "next";
import { Logo } from "@/components/look/logo";
import { Missing } from "@/components/shell/missing";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="wrap flex min-h-19 items-center"><Logo href="/" large /></header>
      <Missing />
    </div>
  );
}
