import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { Suspense, type ReactNode } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { PuzzleSet } from "@/components/puzzles/puzzle-set";
import { requireUser } from "@/lib/accounts/user";
import { morePuzzles, openSet } from "@/lib/puzzles/store";
import { deepgramConnected } from "@/lib/speech/deepgram";
import { learnerToday } from "@/lib/today";

export const metadata: Metadata = {
  title: "Puzzles",
  description: "Short puzzles, some of them made from your own mistakes.",
};

export default function Page({ searchParams }: PageProps<"/puzzles">) {
  return (
    <main className="min-h-[80svh] bg-sun">
      <Suspense fallback={<Message title="Puzzles">Choosing your puzzles.</Message>}>
        <Puzzles searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const Message = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="wrap py-12">
    <h1 className="max-w-[18ch] font-display text-[clamp(2.375rem,5vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">{title}</h1>
    <div className="mt-3 max-w-[54ch] text-[1.1875rem]">{children}</div>
  </div>
);

async function Puzzles({ searchParams }: Pick<PageProps<"/puzzles">, "searchParams">) {
  const user = await requireUser();
  if (!user) return <Message title="Puzzles"><NeedsAccount /></Message>;
  const { talk } = await searchParams;
  const talkId = typeof talk === "string" ? talk : undefined;
  const { puzzles, spare, own } = await openSet(user.id, await learnerToday(), talkId);
  after(() => morePuzzles(user));

  if (!puzzles.length) {
    return (
      <Message title="Well done, that is all">
        <p>{talkId ? "There are no more puzzles from this report today." : "You have done every puzzle for today."}</p>
        <Link href={talkId ? "/puzzles" : "/today"} className="btn mt-6 bg-ink">{talkId ? "Do other puzzles" : "Back to today"}</Link>
      </Message>
    );
  }
  // A new set starts from the beginning.
  return <PuzzleSet key={puzzles.map((p) => p.id).join()} puzzles={puzzles} spare={spare} canSpeak={deepgramConnected()} own={own} />;
}
