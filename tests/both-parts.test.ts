import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { makeAnalysis, makeSpokenLesson } from "@/lib/ai/make-reports";
import type { Facts } from "@/lib/ai/review-answers";
import { serviceReady } from "@/lib/ai/service";
import { mainAnswer, type Planned } from "@/lib/interview/plan";
import type { SpokenAnswer } from "@/lib/talk/report";
import type { TalkTurn } from "@/lib/talk/topics";

/**
 * The website and the running Python service together, with saved replies of
 * Gemini. The README says how to start the service for this test.
 */
type Case = {
  name: string;
  turns: (Pick<TalkTurn, "id" | "speaker" | "text" | "question"> & { speech?: SpokenAnswer })[];
  plan?: Planned[];
} & Facts;
const read = (name: string) => JSON.parse(readFileSync(`ai-service/evals/${name}.json`, "utf8"));

describe.skipIf(!process.env.AI_SERVICE_URL)("the website and the Python service together", () => {
  const { interviews, talks } = read("cases") as { interviews: Case[]; talks: Case[] };
  const expected = read("typescript");

  it("are connected", async () => expect(await serviceReady()).toBe(true));

  it.each([...interviews, ...talks])("make the report and lesson of $name", async ({ name, turns, plan, background, stories }) => {
    const { interview, ...report } = await makeAnalysis(turns, plan ? { plan, facts: { background, stories } } : null);
    expect({ ...report, interview }).toEqual(expected[name].report);

    const spoken = turns.flatMap((turn) => (turn.speech ? [{ ...turn, ...turn.speech }] : []));
    const lesson = await makeSpokenLesson({
      strengths: (interview?.strengths.length ? interview.strengths : report.strengths).join(" "),
      mistakes: report.mistakes.map((mistake, at) => ({ id: String(at), ...mistake })),
      text: { natural: report.natural, swaps: report.swaps, ...(interview && { interview }) },
      answers: spoken,
      interview: plan && { plan, main: plan.flatMap((_, question) => mainAnswer(spoken, question) ?? []) },
    });
    expect(lesson).toEqual(expected[name].lesson);
  });
});
