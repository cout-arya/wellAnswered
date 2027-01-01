import { Suspense, type CSSProperties, type ReactNode } from "react";
import { getUser } from "@/lib/accounts/user";
import { TabLink } from "./nav-link";

/** `colour` is for the links of the other pages, on the colour of the page's top. */
const Tabs = ({ label, colour, className = "mt-6", children }: { label: string; colour: string; className?: string; children: ReactNode }) => (
  <nav aria-label={label} className={`flex flex-wrap gap-2 ${className}`} style={{ "--tab": `var(--color-${colour})` } as CSSProperties}>{children}</nav>
);

/** The pages that prepare for interviews. */
export const InterviewNav = () => (
  <Tabs label="Interview practice" colour="interview-mid">
    <TabLink href="/interview">Mock interview</TabLink>
    <TabLink href="/rounds">Three rounds</TabLink>
    <TabLink href="/stories">My stories</TabLink>
    <TabLink href="/questions">Questions</TabLink>
  </Tabs>
);

/** The pages that show how far the learner has come. */
export const ProgressNav = () => (
  <Tabs label="Progress" colour="paper">
    <TabLink href="/progress">Overview</TabLink>
    <TabLink href="/reports">Reports</TabLink>
    <TabLink href="/badges">Badges</TabLink>
    <TabLink href="/baseline">Starting test</TabLink>
  </Tabs>
);

/** The small extra for people who mix up two sounds. */
export const SoundNav = () => (
  <Tabs label="S and SH" colour="paper">
    <TabLink href="/sounds">Drills</TabLink>
    <TabLink href="/sound-test">Sound test</TabLink>
  </Tabs>
);

/** The pages about the learner. */
export const ProfileNav = () => (
  <Tabs label="Profile and settings" colour="friend-mid" className="">
    <TabLink href="/profile">Profile and goal</TabLink>
    <TabLink href="/settings">Settings</TabLink>
    <Suspense fallback={null}>
      <OwnerTab />
    </Suspense>
  </Tabs>
);

const OwnerTab = async () => (await getUser())?.owner && <TabLink href="/usage">Usage</TabLink>;
