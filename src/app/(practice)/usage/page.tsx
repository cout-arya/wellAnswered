import type { Metadata } from "next";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { ProfileHead } from "@/components/profile/head";
import { Bar } from "@/components/quests/bar";
import { LimitsForm } from "@/components/usage/limits-form";
import { requireUser } from "@/lib/accounts/user";
import { showDay, showLength } from "@/lib/talk/show";
import { inUnits } from "@/lib/usage/limits";
import { readReport, type ServiceReport } from "@/lib/usage/store";

export const metadata: Metadata = { title: "Usage", robots: { index: false } };

export default function Page() {
  return (
    <main className="bg-mist">
      <ProfileHead title="Usage" />
      <div className="wrap grid gap-5.5 pb-16 pt-8">
        <Suspense fallback={<p className="text-lg">Adding up the numbers.</p>}>
          <Report />
        </Suspense>
      </div>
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
      <section aria-labelledby="services" className="tile tile-white">
        <h2 id="services" className="font-display text-[1.75rem] font-extrabold leading-tight">Free services</h2>
        <p className="mt-1 max-w-[70ch]">
          {since
            ? `Counted since ${showDay(since)}. Use from before that day is not included.`
            : "Nothing is counted yet. The numbers begin with the next talk."}{" "}
          This page shows numbers, never what anyone said.
        </p>
        <ul className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => <Service key={service.id} service={service} />)}
        </ul>
      </section>

      <section aria-labelledby="limits" className="tile bg-interview-soft">
        <h2 id="limits" className="font-display text-[1.75rem] font-extrabold leading-tight">Daily limits for each person</h2>
        <p className="mt-1 max-w-[70ch]">
          At the limit, a person cannot start anything new until midnight, India time. A report that has begun is
          always finished. You have no limit yourself.
        </p>
        <LimitsForm limits={limits} />
      </section>

      <section aria-labelledby="people" className="tile tile-white">
        <h2 id="people" className="font-display text-[1.75rem] font-extrabold leading-tight">People</h2>
        <div role="region" aria-label="Use of each person" tabIndex={0} className="mt-3 overflow-x-auto">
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
    <li className={`rounded-2xl p-4.5 ${share >= NEARLY ? "bg-sun" : "bg-mist"}`}>
      <h3 className="font-display text-xl font-bold leading-tight">{name}</h3>
      <p className="mb-2.5 mt-1">
        <strong>{count(used)}</strong>
        {free ? ` of ${count(free)}` : ""} {unit} {PERIODS[per]}
      </p>
      {free ? (
        <Bar done={used} target={free} label={`${name}, used`} tone={share >= NEARLY ? "friend" : "interview"} track={share >= NEARLY ? "bg-white" : undefined} />
      ) : (
        <p className="text-soft">The free amount is not known, so they are only counted.</p>
      )}
      {share >= NEARLY && <p className="mt-1.5 font-bold text-esh">{share >= 1 ? "Used up" : "Almost used up"}</p>}
    </li>
  );
}
