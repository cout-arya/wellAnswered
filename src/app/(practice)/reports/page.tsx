import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { PageHead } from "@/components/look/band";
import { ProgressNav } from "@/components/shell/section-nav";
import { ReportRows } from "@/components/talk/report-rows";
import { requireUser } from "@/lib/accounts/user";
import { weekNumber } from "@/lib/quests/days";
import type { Day } from "@/lib/review";
import { countTalks, pastTalks } from "@/lib/talk/store";
import { learnerToday } from "@/lib/today";

export const metadata: Metadata = { title: "Reports" };

const PER_PAGE = 20;
const KINDS = { talks: "talk", interviews: "interview" } as const;
type Show = keyof typeof KINDS;

export default function Page({ searchParams }: PageProps<"/reports">) {
  return (
    <main>
      <PageHead title="Every talk you have had" tone="tint" nav={<ProgressNav />}>
        Each one is kept with its full report. Open an old one to see how far you have come.
      </PageHead>
      <div className="wrap pb-14 pt-8">
        <Suspense fallback={<p className="text-lg">Opening your reports.</p>}>
          <Reports searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

const address = (show: Show | null, page = 1) => {
  const query = new URLSearchParams({ ...(show && { show }), ...(page > 1 && { page: String(page) }) }).toString();
  return query ? `/reports?${query}` : "/reports";
};

async function Reports({ searchParams }: Pick<PageProps<"/reports">, "searchParams">) {
  const user = await requireUser();
  if (!user) return <NeedsAccount />;
  const asked = await searchParams;
  const show = asked.show === "talks" || asked.show === "interviews" ? asked.show : null;
  const page = Math.min(1000, Math.max(1, Math.floor(Number(asked.page)) || 1));
  const [today, count, talks] = await Promise.all([
    learnerToday(),
    countTalks(user.id),
    pastTalks(user.id, { take: PER_PAGE, skip: (page - 1) * PER_PAGE, kind: show ? KINDS[show] : undefined }),
  ]);
  const all = count.talks + count.interviews;
  const more = (show ? count[show] : all) > page * PER_PAGE;
  const filters: [Show | null, string][] = [
    [null, `All ${all}`],
    ["talks", `${count.talks} ${count.talks === 1 ? "talk" : "talks"}`],
    ["interviews", `${count.interviews} ${count.interviews === 1 ? "interview" : "interviews"}`],
  ];

  return (
    <>
      {all > 0 && (
        <nav aria-label="Show" className="flex flex-wrap gap-2">
          {filters.map(([kind, name]) => (
            <Link
              key={name}
              href={address(kind)}
              aria-current={kind === show ? "page" : undefined}
              className={`press inline-flex min-h-11.5 items-center rounded-[0.875rem] px-4.5 font-bold ${kind === show ? "bg-ink text-white" : "bg-[#e9edf8]"}`}
            >
              {name}
            </Link>
          ))}
        </nav>
      )}
      {talks.length ? (
        [...Map.groupBy(talks, (talk) => weekName(talk.day, today))].map(([week, those]) => (
          <section key={week} className="mt-8" aria-label={week}>
            <h2 className="font-display text-[1.75rem] font-extrabold leading-tight">{week}</h2>
            <ReportRows talks={those} today={today} />
          </section>
        ))
      ) : (
        <Nothing show={show} page={page} />
      )}
      <nav aria-label="Pages" className="mt-6 flex flex-wrap gap-3 empty:hidden">
        {page > 1 && talks.length > 0 && <Link href={address(show, page - 1)} className="btn-quiet">Newer reports</Link>}
        {more && <Link href={address(show, page + 1)} className="btn-quiet">Older reports</Link>}
      </nav>
    </>
  );
}

function weekName(day: Day, today: Day): string {
  const ago = weekNumber(today) - weekNumber(day);
  return ago <= 0 ? "This week" : ago === 1 ? "Last week" : "Before that";
}

function Nothing({ show, page }: { show: Show | null; page: number }) {
  const [title, text, href, action] = page > 1
    ? ["There are no older reports", "You have seen them all.", address(show), "Back to the newest"]
    : show === "interviews"
      ? ["No interviews yet", "A short one takes about 5 minutes, and nobody is judging you.", "/interview", "Choose an interview"]
      : ["Your first report is one talk away", "Talk for a few minutes. Your report then shows what went well and what to change first.", "/talk", "Start talking"];
  return (
    <section className={`tile mt-6 max-w-3xl ${show === "interviews" ? "bg-interview-soft" : "bg-friend-soft"}`}>
      <h2 className="font-display text-[1.75rem] font-extrabold leading-tight">{title}</h2>
      <p className="mb-5 mt-2 max-w-[52ch]">{text}</p>
      <Link href={href} className="btn bg-ink">{action}</Link>
    </section>
  );
}
