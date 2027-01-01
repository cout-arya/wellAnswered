import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { Rounds } from "@/components/interview/rounds";
import { RoundsReport } from "@/components/interview/rounds-report";
import { Band } from "@/components/look/band";
import { Frame } from "@/components/shell/frame";
import { requireUser } from "@/lib/accounts/user";
import { ROUNDS } from "@/lib/interview/rounds";
import { readRounds, sameAgain } from "@/lib/interview/store";
import { readQuestions } from "@/lib/profile";

export const metadata: Metadata = { title: "Three rounds" };

export default function Page({ params }: PageProps<"/rounds/[id]">) {
  return (
    <Suspense fallback={<main className="grid min-h-svh place-items-center bg-interview"><p className="font-display text-2xl font-bold">Opening your question</p></main>}>
      <Practice params={params} />
    </Suspense>
  );
}

async function Practice({ params }: Pick<PageProps<"/rounds/[id]">, "params">) {
  const { id } = await params;
  const user = await requireUser();
  if (!user) return <Frame><main><Band><NeedsAccount /></Band></main></Frame>;
  const set = await readRounds(user.id, id);
  if (!set) notFound();
  if (set.rounds.length < ROUNDS.length) return <Rounds key={set.id} set={set} />;
  return <Frame><main><RoundsReport set={set} again={sameAgain(set, await readQuestions(user.id))} /></main></Frame>;
}
