import type { User } from "@/lib/accounts/user";
import { showLength } from "@/lib/talk/show";
import { readLimits, readUse } from "@/lib/usage/store";
import { Bar } from "../quests/bar";

/** What this person has used today, against the daily limits. */
export async function TodaysUse({ user }: { user: User }) {
  const [use, limits] = await Promise.all([readUse(user.id), readLimits()]);
  const requests = use.requests.toLocaleString("en-IN");
  return (
    <section aria-labelledby="use" className="tile tile-white">
      <h2 id="use" className="font-display text-xl font-bold">Today&rsquo;s use</h2>
      {user.owner ? (
        <p className="mt-2">
          You have spoken for {showLength(use.speechMs)} and used {requests} requests. You are the owner, so you have no
          daily limit.
        </p>
      ) : (
        <>
          <div className="mt-3.5 grid gap-4">
            <div>
              <Bar done={use.speechMs} target={limits.minutes * 60_000} label="Speaking minutes used" tone="friend" />
              <p className="mt-1.5"><strong>{showLength(use.speechMs)}</strong> of {limits.minutes} speaking minutes</p>
            </div>
            <div>
              <Bar done={use.requests} target={limits.requests} label="Requests used" />
              <p className="mt-1.5"><strong>{requests}</strong> of {limits.requests.toLocaleString("en-IN")} requests</p>
              <p className="text-[0.9375rem] text-soft">Each reply, voice and check is one request.</p>
            </div>
          </div>
          <p className="mt-4 border-t border-line pt-3.5 text-[0.9375rem] leading-snug text-soft">
            The app runs on free services that everyone shares. You get new minutes at midnight, India time.
          </p>
        </>
      )}
    </section>
  );
}
