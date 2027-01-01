import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NeedsAccount } from "@/components/account/needs-account";
import { StoryCard } from "@/components/interview/story-card";
import { PageHead } from "@/components/look/band";
import { Icon } from "@/components/look/icon";
import { InterviewNav } from "@/components/shell/section-nav";
import { requireUser } from "@/lib/accounts/user";
import { readStories } from "@/lib/interview/stories";
import { STORIES_GOAL, THEMES } from "@/lib/interview/themes";

export const metadata: Metadata = {
  title: "My stories",
  description: "True stories that are ready to tell in an interview.",
};

export default function Page() {
  return (
    <main>
      <PageHead title="True stories, ready to tell" tone="interview" nav={<InterviewNav />} aside={<Suspense fallback={<Shelf />}><Ready /></Suspense>}>
        Many questions begin with &ldquo;Tell me about a time&rdquo;. Prepare a
        few true stories, and you always have something to say.
      </PageHead>
      <div className="wrap pb-16 pt-10 sm:pt-12">
        <Suspense fallback={<p className="text-lg">Opening your stories.</p>}>
          <Stories />
        </Suspense>
      </div>
    </main>
  );
}

async function Ready() {
  const user = await requireUser();
  return user && <Shelf count={(await readStories(user.id)).length} />;
}

/** One place for each story that is needed. */
const Shelf = ({ count }: { count?: number }) => (
  <div className="min-w-0 flex-[1_1_min(100%,20rem)]">
    <p className={`mb-3.5 flex items-baseline gap-2 ${count === undefined ? "invisible" : ""}`} data-testid={count === undefined ? undefined : "count"}>
      <span className="font-display text-[4rem] font-extrabold leading-none">{count ?? 0}</span>{" "}
      <strong className="text-[1.3125rem]">{(count ?? 0) >= STORIES_GOAL ? "stories ready" : `of ${STORIES_GOAL} stories ready`}</strong>
    </p>
    <div aria-hidden className="grid grid-cols-6 gap-2">
      {Array.from({ length: STORIES_GOAL }, (_, i) => (
        <span key={i} className={`grid h-[clamp(3.5rem,7vw,5.75rem)] place-items-center rounded-[0.875rem] ${i < (count ?? 0) ? "bg-white text-ess" : "bg-[#8facf8]"}`}>
          <Icon name={i < (count ?? 0) ? "check" : "plus"} size={24} />
        </span>
      ))}
    </div>
    <p className="mt-3.5">Six stories are enough for most interviews.</p>
  </div>
);

async function Stories() {
  const user = await requireUser();
  if (!user) return <NeedsAccount />;
  const stories = await readStories(user.id);
  const told = new Set(stories.map((s) => s.theme));
  const left = THEMES.filter((theme) => !told.has(theme.id));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-13">
      {stories.length > 0 && (
        <section aria-label="Your stories">
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3">
            {stories.map((story, i) => <StoryCard key={story.id} story={story} open={i === 0} />)}
          </ul>
        </section>
      )}
      {left.length > 0 && (
        <section aria-labelledby="ideas">
          <h2 id="ideas" className="title">{stories.length ? "Add another story" : "Start with one of these"}</h2>
          <p className="mt-1.5 text-[1.1875rem]">Tell it aloud in your own way. The app puts it in order, and you check that it is true.</p>
          <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(min(16.25rem,100%),1fr))] gap-3.5">
            {left.map((theme) => (
              <li key={theme.id} className="flex">
                <Link href={`/stories/new?theme=${theme.id}`} className="press flex flex-1 flex-col gap-1 rounded-[1.375rem] border-2 border-dashed border-interview bg-white p-5 leading-snug">
                  <strong className="font-display text-[1.375rem] font-bold leading-tight">{theme.name}</strong>
                  {theme.hint}
                  <span className="mt-auto flex items-center gap-1.5 pt-3.5 font-bold text-ess"><Icon name="mic" size={18} />Tell it</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
