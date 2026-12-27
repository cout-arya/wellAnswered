import "server-only";
import type { InterviewReview, Planned } from "@/lib/interview/plan";
import type { Lesson, Mistake, ReportText, SpokenAnswer } from "@/lib/talk/report";
import type { TalkTurn } from "@/lib/talk/topics";
import { writeLesson } from "./lesson";
import { analyseTalk, type Analysis } from "./report";
import { reviewInterview, type Facts } from "./review-answers";
import { askService, lessonReply, reportReply, reviewReply, serviceConnected } from "./service";

/**
 * Reports and lessons are made by the Python service in `ai-service` when its
 * address is set, and by the code in this folder when it is not. Both do the same.
 */

type Line = Pick<TalkTurn, "id" | "speaker" | "text" | "question">;
type Review = InterviewReview & { strengths: string[] };

/** Only what the service needs. The database row also holds a user id, which stays here. */
const toSend = (plan: Planned[], { background, stories }: Facts) => ({
  plan: plan.map(({ type, text }) => ({ type, text })),
  background: background && { targetRole: background.targetRole, resumeText: background.resumeText, jobDescription: background.jobDescription },
  stories: stories.map(({ title, situation, action, result }) => ({ title, situation, action, result })),
});
const lines = (turns: Line[]) => turns.map(({ id, speaker, text, question }) => ({ id, speaker, text, question }));

/** Everything about one finished talk or interview. */
export async function makeAnalysis(
  turns: Line[],
  interview: { plan: Planned[]; facts: Facts } | null,
): Promise<Analysis & { interview: Review | null }> {
  if (serviceConnected()) {
    const body = { turns: lines(turns), interview: interview && toSend(interview.plan, interview.facts) };
    return (await askService("/reports", body, reportReply)).report;
  }
  const [analysis, review] = await Promise.all([
    analyseTalk(turns),
    interview ? reviewInterview({ plan: interview.plan, lines: turns }, interview.facts) : null,
  ]);
  return { ...analysis, interview: review };
}

/** Feedback on one answer that was given several times. */
export async function reviewRound(question: Planned, turns: Line[], facts: Facts): Promise<Review> {
  if (serviceConnected()) {
    return (await askService("/reviews", { turns: lines(turns), interview: toSend([question], facts) }, reviewReply)).review;
  }
  return reviewInterview({ plan: [question], lines: turns }, facts, { fixes: false });
}

/** The mentor's spoken lesson about a finished report. */
export async function makeSpokenLesson(report: {
  strengths: string;
  mistakes: Mistake[];
  text: ReportText;
  answers: SpokenAnswer[];
  /** Set for an interview, with the longest answer to each question. */
  interview?: { plan: Planned[]; main: SpokenAnswer[] };
}): Promise<Lesson> {
  if (!serviceConnected()) return writeLesson(report);
  const numbers = ({ speechMs, words, longPauses, fillers, repeats, sounds }: SpokenAnswer) => ({
    speechMs, words, longPauses, fillers, repeats, sounds: sounds && { weak: sounds.weak },
  });
  const { interview } = report;
  const body = {
    strengths: report.strengths,
    mistakes: report.mistakes.map(({ kind, rule, said, better, reason }) => ({ kind, rule, said, better, reason })),
    swaps: report.text.swaps,
    answers: report.answers.map(numbers),
    interview: interview
      ? { plan: interview.plan.map(({ type, text }) => ({ type, text })), fixes: report.text.interview?.fixes ?? [], main: interview.main.map(numbers) }
      : null,
  };
  return (await askService("/lessons", body, lessonReply)).lesson;
}
