import { Suspense } from "react";
import { getUser } from "@/lib/accounts/user";
import { readProfile } from "@/lib/profile";
import { dayNumber } from "@/lib/quests/days";
import { learnerToday } from "@/lib/today";
import { Band } from "../look/band";
import { Icon } from "../look/icon";
import { ProfileNav } from "../shell/section-nav";

/** The top of the pages about the learner: who they are, and what they prepare for. */
export const ProfileHead = ({ title }: { title: string }) => (
  <Band tone="friend" className="flex flex-wrap items-center gap-x-6 gap-y-6 py-8 sm:py-9.5">
    <span aria-hidden className="grid size-[clamp(4.5rem,9vw,7.25rem)] shrink-0 place-items-center rounded-[28%] bg-ink font-display text-[clamp(2.25rem,4.6vw,3.625rem)] font-extrabold text-white">
      <Suspense fallback={<Icon name="user" size={40} />}>
        <Initial />
      </Suspense>
    </span>
    <div className="min-w-0 flex-[1_1_11rem]">
      <h1 className="font-display text-[clamp(2.25rem,4.6vw,3.625rem)] font-extrabold leading-[1.02] tracking-[-0.01em]">{title}</h1>
      <p className="mt-1.5 min-h-[2.75em] text-[1.1875rem] leading-snug sm:min-h-[1.375em]">
        <Suspense fallback={null}>
          <AboutMe />
        </Suspense>
      </p>
    </div>
    <ProfileNav />
  </Band>
);

const Initial = async () => (await getUser())?.name.trim()[0]?.toUpperCase() ?? <Icon name="user" size={40} />;

async function AboutMe() {
  const user = await getUser();
  if (!user) return null;
  const [profile, today] = await Promise.all([readProfile(user.id), learnerToday()]);
  const days = profile?.interviewDate ? dayNumber(profile.interviewDate) - dayNumber(today) : -1;
  const when = days < 0 ? "" : days === 0 ? "Interview today." : days === 1 ? "Interview tomorrow." : `Interview in ${days} days.`;
  return [user.name, profile?.targetRole].filter(Boolean).map((part) => `${part}.`).concat(when).join(" ");
}
