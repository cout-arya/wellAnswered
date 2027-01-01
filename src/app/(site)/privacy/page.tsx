import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageHead } from "@/components/look/band";
import { Icon, type IconName } from "@/components/look/icon";

export const metadata: Metadata = {
  title: "Privacy and terms",
  description: "What the app stores, where recordings go and how to delete everything.",
};

const SECTIONS = {
  voice: "Your voice",
  camera: "Your camera",
  talks: "Your talks and interviews",
  account: "What your account holds",
  resume: "Your resume and answers",
  companies: "Who handles the data",
  control: "See it, take it, delete it",
  terms: "Terms",
};

const Section = ({ id, children }: { id: keyof typeof SECTIONS; children: ReactNode }) => (
  <section id={id} aria-labelledby={`${id}-title`} className="border-t border-line py-8 first:border-0 first:pt-0">
    <h2 id={`${id}-title`} className="font-display text-[1.75rem] font-extrabold leading-tight">{SECTIONS[id]}</h2>
    <div className="mt-3 grid gap-3 text-lg">{children}</div>
  </section>
);

/** The most important points, for people who read no further. */
const SHORT: { icon: IconName; title: string; text: string; look: string }[] = [
  { icon: "mic", title: "Your voice is not saved", text: "The server only passes it on to be checked. A copy for you stays in your browser.", look: "bg-friend-soft" },
  { icon: "interview", title: "Never your camera", text: "An interview looks like a video call, but only the interviewer is shown.", look: "bg-interview-soft" },
  { icon: "doc", title: "Your words are saved", text: "Talks and reports are kept as text in your account, until you delete it.", look: "bg-sun" },
  { icon: "lock", title: "Nothing is sold", text: "There are no advertisements. You can take a copy of your data, or delete it.", look: "bg-mist" },
];

export default function Privacy() {
  return (
    <main>
      <PageHead title="Privacy and terms" tone="tint">
        The app keeps your words and scores, not your voice. Last changed on 1 January 2027.
      </PageHead>
      <div className="wrap pb-16 pt-10">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SHORT.map(({ icon, title, text, look }) => (
            <li key={title} className={`tile ${look}`}>
              <span className="grid size-11.5 place-items-center rounded-md bg-white"><Icon name={icon} size={22} /></span>
              <h2 className="mt-3.5 font-display text-xl font-bold leading-tight">{title}</h2>
              <p className="mt-1">{text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 flex flex-wrap items-start gap-x-16 gap-y-8">
          <nav aria-label="On this page" className="w-full lg:sticky lg:top-6 lg:w-64">
            <ul className="flex flex-wrap gap-2 lg:grid lg:gap-0.5">
              {Object.entries(SECTIONS).map(([id, title]) => (
                <li key={id}>
                  <a href={`#${id}`} className="flex min-h-11 items-center rounded-md bg-mist px-3.5 font-bold hover:bg-interview-soft lg:bg-transparent">{title}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0 max-w-[65ch] flex-1">
          <Section id="voice">
            <p>
              When you record, the audio goes through the app&rsquo;s server to
              Deepgram, which writes down what you said, or to Microsoft Azure, which
              checks your pronunciation. The app does not save it on the server, and
              asks Deepgram not to use it for training.
            </p>
            <p>
              Your recordings from talks, interviews and tests stay in the browser you used, so
              you can hear yourself in a report. You can delete them in Settings. Clearing
              browser data deletes them too.
            </p>
          </Section>
          <Section id="camera">
            <p>
              The app never uses your camera. An interview looks like a video call, but
              only the interviewer is shown.
            </p>
          </Section>
          <Section id="talks">
            <p>
              Your speaking partner and your interviewers are AI, not people. The
              interviewers&rsquo; faces are made by a computer too. What
              you say is sent as text to Google Gemini, which writes the replies,
              your report and your mentor&rsquo;s lesson. In an interview, your
              resume text, target job and stories are sent too. Do not share passwords, bank details or other people&rsquo;s private
              matters.
            </p>
            <p>
              Your mistakes are also sent to Gemini to write new puzzles about them.
            </p>
            <p>
              Your partner can remember light facts, such as a plan or a hobby. The
              Talk page and Settings show them, and you can make your partner forget them there.
            </p>
          </Section>
          <Section id="account">
            <ul className="grid list-disc gap-2 pl-6">
              <li>Your name, email address and picture link from Google</li>
              <li>When you signed in, with the IP address and browser used</li>
              <li>Your practice days, scores and review dates</li>
              <li>Your goal, resume text, job description and questions</li>
              <li>Transcripts of your talks, interviews and answers, with counts of pauses and fillers</li>
              <li>The stories you save</li>
              <li>Your reports, with your mistakes and lessons, and what your partner remembers</li>
              <li>Your puzzles and answers. Your streak, points and badges are counted from these and your talks</li>
              <li>How many minutes you spoke and how many requests you used each day, for the daily limits</li>
            </ul>
            <p>
              The owner of the app can see your name, your email and these daily
              numbers. The app has no page that shows the owner your words.
            </p>
            <p>
              The app uses Google only to check who you are. It cannot read your
              email or files, and it does not keep Google&rsquo;s access keys.
            </p>
            <p>
              Cookies in your browser keep you signed in and hold your time zone, so
              that a day ends at your midnight. Your choices for voice, captions, text size and
              movement stay in your browser.
            </p>
          </Section>
          <Section id="resume">
            <p>
              The app looks for your name, email, phone number, links and address, and
              removes them before saving your resume. It can miss some, so check the
              saved text. That text goes to Google Gemini to write your questions, and
              your test answers go there to check that they cover the question.
            </p>
            <p>
              On its free plan, Google may use everything Gemini receives to improve
              its products.
            </p>
          </Section>
          <Section id="companies">
            <p>
              Google handles sign-in and Gemini, Microsoft Azure creates the voices and
              checks pronunciation, Deepgram writes transcripts, Neon stores the database,
              and Vercel runs the online version. Your data is not sold or used for advertising.
            </p>
          </Section>
          <Section id="control">
            <p>
              In Settings you can download a copy of everything in your account as one file.
            </p>
            <p>
              To leave, open Settings and choose Delete my account. This removes your account
              and everything in it from the database, and your recordings from that browser.
              It cannot be undone.
            </p>
          </Section>
          <Section id="terms">
            <p>
              Scores are a guide for practice and can be wrong. They do not measure
              your ability or promise a job. Use the app for your own practice, and
              do not record other people without their permission.
            </p>
          </Section>
          </div>
        </div>
      </div>
    </main>
  );
}
