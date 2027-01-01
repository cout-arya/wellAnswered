import { readMyData } from "@/lib/accounts/my-data";
import { allow, fail } from "@/lib/speech/api";
import { learnerToday } from "@/lib/today";

/** A copy of everything in the learner's account, as one file. */
export async function GET(request: Request) {
  const asked = await allow(request);
  if (asked.refused) return asked.refused;
  if (!asked.user) return fail(404, "no_account", "There is no account on this copy of the app.");
  const data = await readMyData(asked.user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="wellanswered-${await learnerToday()}.json"`,
      "cache-control": "private, no-store",
    },
  });
}
