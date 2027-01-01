"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { accountsReady } from "@/lib/accounts/settings";
import { getUser } from "@/lib/accounts/user";
import { learnerDay } from "@/lib/progress";
import { finishTalk, forgetMemories, startTalk } from "@/lib/talk/store";
import { stopped } from "@/lib/usage/meter";

async function signedIn() {
  const user = await getUser();
  if (!user) redirect(accountsReady() ? "/sign-in" : "/talk");
  return user;
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function beginTalk(form: FormData) {
  const user = await signedIn();
  // The page says why when a daily limit is reached.
  if (await stopped(user, "speaking")) redirect("/talk");
  const id = await startTalk(user.id, {
    topicId: text(form, "topic"),
    partnerId: text(form, "partner"),
    day: learnerDay(text(form, "day") || null),
  });
  redirect(`/talk/${id}`);
}

/** Ends a talk. The page then shows its report. */
export async function endTalk(id: string) {
  const user = await signedIn();
  await finishTalk(user.id, String(id));
  refresh();
}

/** Forgets one thing about the learner, or everything without an `id`. */
export async function forget(id?: string) {
  const user = await signedIn();
  await forgetMemories(user.id, id === undefined ? undefined : String(id));
  refresh();
}
