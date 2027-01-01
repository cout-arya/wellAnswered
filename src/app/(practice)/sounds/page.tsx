import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/look/band";
import { SoundNav } from "@/components/shell/section-nav";
import { SoundTrainer } from "@/components/sound-trainer/sound-trainer";
import { requireUser } from "@/lib/accounts/user";
import { readProgress } from "@/lib/progress";
import { azureConnected } from "@/lib/speech/azure";

export const metadata: Metadata = {
  title: "Sound trainer",
  description: "Practise a clear S and SH in phrases for job interviews.",
};

export default function Page() {
  return (
    <main>
      <PageHead title="Sound trainer" tone="tint" nav={<SoundNav />}>
        Eight short drills a day, for people who mix up S and SH. A phrase that goes wrong comes back.
      </PageHead>
      <div className="wrap pb-16 pt-9">
        <Suspense fallback={<p className="text-lg">Opening the trainer.</p>}>
          <Trainer />
        </Suspense>
      </div>
    </main>
  );
}

async function Trainer() {
  const user = await requireUser();
  return (
    <SoundTrainer
      azureConnected={azureConnected()}
      saved={user && (await readProgress(user.id))}
    />
  );
}
