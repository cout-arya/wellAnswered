import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/accounts/user";
import { isNew } from "@/lib/profile";

/** Opens the plan for today, or asks new learners for their goal first. Only the sound extra works without an account. */
export default function Start() {
  return (
    <Suspense fallback={<p className="p-8 text-lg">Opening your practice.</p>}>
      <Next />
    </Suspense>
  );
}

async function Next(): Promise<never> {
  const user = await requireUser();
  if (!user) redirect("/sounds");
  redirect((await isNew(user.id)) ? "/welcome" : "/today");
}
