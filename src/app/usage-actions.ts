"use server";

import { refresh } from "next/cache";
import type { FormState } from "@/app/profile-actions";
import { getUser } from "@/lib/accounts/user";
import { limitsInput, saveLimits } from "@/lib/usage/store";

/** Changes the daily limits for everyone. Only the owner may do this. */
export async function submitLimits(_: FormState, form: FormData): Promise<FormState> {
  if (!(await getUser())?.owner) return { error: "Only the owner can change the limits." };
  const values = { minutes: String(form.get("minutes") ?? ""), requests: String(form.get("requests") ?? "") };
  const limits = limitsInput.safeParse(values);
  if (!limits.success) {
    return { fields: Object.fromEntries(limits.error.issues.toReversed().map((issue) => [String(issue.path[0]), issue.message])), values };
  }
  await saveLimits(limits.data);
  refresh();
  return { message: "Saved. The new limits work within half a minute." };
}
