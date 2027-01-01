import type { Metadata } from "next";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { BaselineIntro } from "@/components/baseline/intro";
import { BaselineResults } from "@/components/baseline/results";
import { BaselineTest } from "@/components/baseline/test";
import { Band, PageHead } from "@/components/look/band";
import { ProgressNav } from "@/components/shell/section-nav";
import { DayLimit } from "@/components/usage/day-limit";
import { requireUser } from "@/lib/accounts/user";
import { geminiConnected } from "@/lib/ai/gemini";
import { openBaseline, readBaselines } from "@/lib/baseline-store";
import { deepgramConnected } from "@/lib/speech/deepgram";
import { stopped } from "@/lib/usage/meter";

export const metadata: Metadata = { title: "Starting test" };

export default function Page() {
  return (
    <main>
      <Suspense fallback={<PageHead title="Starting test" tone="tint" nav={<ProgressNav />}>Opening your test.</PageHead>}>
        <Baseline />
      </Suspense>
    </main>
  );
}

async function Baseline() {
  const user = await requireUser();
  const plain = <PageHead title="Starting test" tone="tint" nav={<ProgressNav />} />;
  if (!user) return <>{plain}<Band><NeedsAccount /></Band></>;

  const limit = await stopped(user, "speaking");
  if (limit) return <>{plain}<Band><DayLimit reason={limit} /></Band></>;
  const missing = [!deepgramConnected() && "Deepgram", !geminiConnected() && "Gemini"].filter((name): name is string => Boolean(name));
  const open = await openBaseline(user.id);
  if (open && !missing.length) return <BaselineTest key={open.id} done={open.done} />;
  const finished = await readBaselines(user.id);
  return finished.length ? <BaselineResults results={finished} /> : <BaselineIntro missing={missing} />;
}
