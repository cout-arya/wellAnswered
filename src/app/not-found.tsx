import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/look/logo";
import { Message } from "@/components/shell/message";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="wrap flex min-h-19 items-center"><Logo href="/" large /></header>
      <Message
        title="There is nothing at this table"
        actions={
          <>
            <Link href="/today" className="btn bg-ink">Go to Today</Link>
            <Link href="/" className="btn bg-white text-ink">Go to the home page</Link>
          </>
        }
      >
        This page does not exist. The address may have a mistake, or what was here is deleted.
      </Message>
    </div>
  );
}
