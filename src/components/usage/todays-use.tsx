import type { User } from "@/lib/accounts/user";
import { showLength } from "@/lib/talk/show";
import { readLimits, readUse } from "@/lib/usage/store";
import { Bar } from "../quests/bar";

/** What this person has used today, against the daily limits. */
export async function TodaysUse({ user }: { user: User }) {
  const [use, limits] = await Promise.all([readUse(user.id), readLimits()]);
  return (
    <section aria-labelledby="use" className="mt-12 max-w-[60ch] border-t border-line pt-8">
      <h2 id="use" className="font-display text-2xl font-bold">Today&rsquo;s use</h2>
      {user.owner ? (
        <p className="mt-3 text-lg">
          You have spoken for {showLength(use.speechMs)} and used {use.requests.toLocaleString("en-IN")} requests. You
          are the owner, so you have no daily limit.
        </p>
      ) : (
        <>
          <p className="mt-3 text-lg">
            The app runs on free services that everyone shares, so each person has a daily limit. You get new minutes
            and requests at midnight, India time.
          </p>
          <div className="mt-5 grid max-w-sm gap-5">
            <div>
              <Bar done={use.speechMs} target={limits.minutes * 60_000} label="Speaking minutes used" tone="friend" />
              <p className="mt-1.5"><strong>{showLength(use.speechMs)}</strong> of {limits.minutes} speaking minutes</p>
            </div>
            <div>
              <Bar done={use.requests} target={limits.requests} label="Requests used" />
              <p className="mt-1.5"><strong>{use.requests.toLocaleString("en-IN")}</strong> of {limits.requests.toLocaleString("en-IN")} requests</p>
              <p className="text-soft">Each reply, voice and check is one request.</p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
