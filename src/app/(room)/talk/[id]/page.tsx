import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { Band } from "@/components/look/band";
import { Cafe } from "@/components/look/drawings";
import { Frame } from "@/components/shell/frame";
import { Conversation } from "@/components/talk/conversation";
import { Report } from "@/components/talk/report";
import { requireUser } from "@/lib/accounts/user";
import { enoughToReport, readTalk } from "@/lib/talk/store";

export const metadata: Metadata = { title: "Talk" };

export default function Page({ params }: PageProps<"/talk/[id]">) {
  return (
    <Suspense fallback={<main className="grid min-h-svh place-items-center bg-friend"><p className="font-display text-2xl font-bold">Opening your talk</p></main>}>
      <Talk params={params} />
    </Suspense>
  );
}

async function Talk({ params }: Pick<PageProps<"/talk/[id]">, "params">) {
  const { id } = await params;
  const user = await requireUser();
  if (!user) return <Frame><main><Band><NeedsAccount /></Band></main></Frame>;
  const talk = await readTalk(user.id, id);
  if (!talk) notFound();
  if (talk.plan) redirect(`/interview/${id}`);
  return talk.ended ? (
    <Frame><main><Report talk={talk} canReport={enoughToReport(talk.turns)} /></main></Frame>
  ) : (
    <Conversation
      key={talk.id}
      id={talk.id}
      topic={talk.topic.name}
      partner={talk.partner.name}
      saved={talk.turns}
      scene={<Cafe who={talk.partner.id} calm className="h-full" />}
    />
  );
}
