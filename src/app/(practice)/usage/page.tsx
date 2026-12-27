import type { Metadata } from "next";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { Band, PageHead } from "@/components/look/band";
import { Bar } from "@/components/quests/bar";
import { ProfileNav } from "@/components/shell/section-nav";
import { LimitsForm } from "@/components/usage/limits-form";
import { requireUser } from "@/lib/accounts/user";
import { showDay, showLength } from "@/lib/talk/show";
import { inUnits } from "@/lib/usage/limits";
import { readReport, type ServiceReport } from "@/lib/usage/store";

export const metadata: Metadata = { title: "Usage", robots: { index: false } };

export default function Page() {
  return (
    <main>
      <PageHead title="Usage" tone="warm">For the owner of the app. It shows numbers, never what anyone said.</PageHead>
      <Band className="pb-12 pt-7">
        <ProfileNav />
        <Suspense fallback={<p className="mt-7 text-lg">Adding up the numbers.</p>}>
          <Report />
        </Suspense>
      </Band>
    </main>
  );
}

const count = (value: number) => value.toLocaleString("en-IN");
const PERIODS = { day: "today", month: "this month", ever: "so far" };

async function Report() {
  const user = await requireUser();
  if (!user) return <NeedsAccount />;
  if (!user.owner) return <p className="max-w-[60ch] text-lg">Only the owner of the app can see this page.</p>;
  const { services, people, since, limits } = await readReport();

  return (
    <>
      <section aria-labelledby="services">
        <h2 id="services" className="font-display text-3xl font-bold">Free services</h2>
        <p className="mt-2 max-w-[62ch] text-lg">
          {since
            ? `Counted since ${showDay(since)}. Use from before that day is not included.`
            : "Nothing is counted yet. The numbers begin with the next talk."}
        </p>
        <ul className="mt-6 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {services.map((service) => <Service key={service.id} service={service} />)}
        </ul>
      </section>

      <section aria-labelledby="limits" className="mt-14">
        <h2 id="limits" className="font-display text-3xl font-bold">Daily limits for each person</h2>
        <p className="mt-2 max-w-[62ch] text-lg">
          At the limit, a person cannot start anything new until midnight, India time. A report that has begun is
          always finished. You have no limit yourself.
        </p>
        <LimitsForm limits={limits} />
      </section>

      <section aria-labelledby="people" className="mt-14">
        <h2 id="people" className="font-display text-3xl font-bold">People</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-xl text-left">
            <thead>
              <tr className="border-b-2 border-ink">
                <th className="py-2.5 pr-5">Person</th>
                <th className="py-2.5 pr-5">Spoken today</th>
                <th className="py-2.5 pr-5">Requests today</th>
                <th className="py-2.5 pr-5">Spoken in 7 days</th>
                <th className="py-2.5">Requests in 7 days</th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id} className="border-b border-line align-top">
                  <th scope="row" className="py-3 pr-5 font-normal">
                    <strong>{person.name}</strong>
                    <br />
                    <span className="break-all text-soft">{person.email}</span>
                  </th>
                  <td className="py-3 pr-5">{showLength(person.today.speechMs)}</td>
                  <td className="py-3 pr-5">{count(person.today.requests)}</td>
                  <td className="py-3 pr-5">{showLength(person.week.speechMs)}</td>
                  <td className="py-3">{count(person.week.requests)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/** From this share of the free amount on, the owner is warned. */
const NEARLY = 0.8;

function Service({ service }: { service: ServiceReport }) {
  const { name, unit, per, free } = service;
  const used = inUnits(service, service.used);
  const share = free ? used / free : 0;
  return (
    <li>
      <h3 className="font-display text-2xl font-bold">{name}</h3>
      <p className="mb-2.5 mt-1">
        <strong>{count(used)}</strong>
        {free ? ` of ${count(free)}` : ""} {unit} {PERIODS[per]}
      </p>
      {free ? (
        <Bar done={used} target={free} label={`${name}, used`} tone={share >= NEARLY ? "friend" : "interview"} />
      ) : (
        <p className="text-soft">The free amount is not known, so they are only counted.</p>
      )}
      {share >= NEARLY && <p className="mt-1.5 font-bold text-esh">{share >= 1 ? "Used up" : "Almost used up"}</p>}
    </li>
  );
}
