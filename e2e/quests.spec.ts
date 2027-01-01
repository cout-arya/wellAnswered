import { expect, test, type Page } from "@playwright/test";
import { bareText } from "../src/lib/puzzles/puzzles";
import { GAPS, ORDERS, SLIPS } from "../src/lib/puzzles/bank";
import { dayFrom, dayIn, dayNumber } from "../src/lib/quests/days";
import { pointsOf } from "../src/lib/quests/game";
import { emptyDay, isDone, questsDone, questsFor, type DayFacts } from "../src/lib/quests/quests";
import { WORDS } from "../src/lib/quests/words";
import { APP, makeLearner, query, signIn } from "./learners";

const ZONE = "Asia/Kolkata";
// Online, Vercel adds this header, so the first page already shows the right day.
test.use({ baseURL: APP, timezoneId: ZONE, extraHTTPHeaders: { "x-vercel-ip-timezone": ZONE } });

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
async function picture(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png`, fullPage: true });
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await overflow(page), name).toBe(0);
  await page.screenshot({ path: `test-results/${name}-phone.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
}
const next = (page: Page) => page.getByRole("button", { name: /^(Next puzzle|Finish)$/ }).click();
const place = (page: Page, text: string) => expect(page.getByTestId("place")).toHaveText(text);
const checkAnswer = (page: Page) => page.getByRole("button", { name: "Check answer" }).click();

/** Every quest of the day shows how far the learner is, whatever the day asks for. */
async function showsQuests(page: Page, facts: DayFacts) {
  const list = page.getByRole("region", { name: "Today’s three quests" }).getByRole("listitem");
  await expect(list).toHaveCount(3);
  for (const [i, quest] of questsFor(facts.day).entries()) {
    await expect(list.nth(i).getByRole("heading")).toHaveText(quest.name);
    await expect(list.nth(i)).toContainText(isDone(quest, facts) ? "Done, 20 points" : quest.show(quest.measure(facts)));
  }
}

/** Taps words until the sentence is built. */
async function build(page: Page, sentence: string) {
  for (const word of bareText(sentence).split(" ")) {
    await page.getByTestId("words").getByRole("button", { name: new RegExp(`^${word}$`, "i") }).first().click();
  }
}

test("a set of puzzles uses the learner's own mistake, and finishes a quest", async ({ page, context }) => {
  test.setTimeout(60_000);
  await makeLearner("diya");
  await signIn(context, "diya");
  // The quests change every day, so the numbers are worked out here.
  const day = dayIn(ZONE, new Date());
  const before = { ...emptyDay(day), answers: 1, speechMs: 200_000, longestMs: 200_000, full: 1, topics: ["food"] };
  const after = { ...before, puzzles: 5, right: 2 };
  await query(`INSERT INTO "conversation" ("id","userId","topic","partner","day") VALUES ('diyas-talk','diya','food','anu',$1)`, [day]);
  await query(`INSERT INTO "turn" ("id","conversationId","position","speaker","text","speechMs","words") VALUES ('diyas-turn','diyas-talk',1,'learner','He go to market',200000,300)`);
  await query(`INSERT INTO "correction" ("id","userId","conversationId","said","better","rule","reason") VALUES ('cdiyasmistake01','diya','diyas-talk','He go to market','He goes to the market','he, she, it','Add -es after he.')`);

  // Pages that were visited before stay in the document, so only the one on screen is searched.
  const main = page.getByRole("main");
  await page.goto("/today");
  const plan = page.getByRole("region", { name: "Today’s three quests" });
  await expect(plan).toContainText(`${questsDone(before)} of 3 done`);
  await expect(page.getByRole("region", { name: "Say it the better way" })).toContainText("He goes to the market");
  await expect(page.getByRole("heading", { name: "1 day in a row" })).toBeVisible();
  const points = page.getByTestId("points");
  await expect(points).toHaveText(`${pointsOf(before)} points so far`);
  await showsQuests(page, before);
  await picture(page, "today-plan");

  await page.getByRole("link", { name: "Puzzles", exact: true }).click();
  await place(page, "Puzzle 1 of 5");
  await expect(page.getByText("Made from your own mistake", { exact: true })).toBeVisible();
  await expect(main.getByText("He go to market")).toBeVisible();
  await build(page, "He goes to the");
  // A word can be put back.
  await page.getByTestId("sentence").getByRole("button", { name: "the" }).click();
  await build(page, "the market");
  await picture(page, "puzzle-tiles");
  await checkAnswer(page);
  await expect(page.getByRole("status")).toContainText("Yes, that’s right.");
  await expect(page.getByTestId("answer")).toHaveText("He goes to the market");
  await picture(page, "puzzle-answer");
  await page.getByRole("button", { name: "Hear it" }).click();
  await expect(page.getByText("The voice could not be played")).toBeHidden();
  // The keyboard goes on from here without a mouse.
  await page.getByRole("button", { name: "Next puzzle" }).focus();
  await page.keyboard.press("Enter");

  await place(page, "Puzzle 2 of 5");
  const word = WORDS.find((w) => w.word === "manage")!;
  await expect(page.getByRole("heading", { name: "What does this word mean?" })).toBeFocused();
  await page.locator(`input[type=radio]:not([value="${word.meaning}"])`).first().check();
  await checkAnswer(page);
  await expect(page.getByRole("status")).toContainText("Not this time.");
  await expect(page.getByTestId("answer")).toHaveText(`manage: ${word.meaning}`);
  await next(page);

  await place(page, "Puzzle 3 of 5");
  await expect(page.getByRole("heading", { name: "Fill the gap" })).toBeVisible();
  await picture(page, "puzzle-gap");
  // The page wrote a new puzzle about the mistake while the learner was away, or the bank has one.
  for (const answer of [GAPS[0].answer, "built"]) {
    const option = page.getByRole("radio", { name: answer, exact: true });
    if (await option.count()) await option.check();
  }
  await checkAnswer(page);
  await expect(page.getByRole("status")).toContainText("Yes, that’s right.");
  await next(page);

  await place(page, "Puzzle 4 of 5");
  await page.getByRole("button", { name: "Show me" }).click();
  await expect(page.getByTestId("answer")).toHaveText(ORDERS[0].sentence);
  await next(page);

  // The stand-in always hears a sentence about a shopping app, so this is not right.
  await place(page, "Puzzle 5 of 5");
  await page.getByRole("button", { name: "Show me the sentence" }).click();
  await expect(main.getByText("He goes to the market")).toBeVisible();
  await page.getByRole("button", { name: "Speak", exact: true }).click();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "I’m done" }).click();
  await expect(page.getByText("I heard: “I built the payment screen for a shopping app.”")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await picture(page, "puzzle-say");
  await page.getByRole("button", { name: "Go on" }).click();
  await next(page);
  await expect(page.getByRole("heading", { name: "2 of 5 right" })).toBeVisible();
  await expect(page.getByText("You earned 10 points.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "These come back tomorrow" })).toBeVisible();
  await picture(page, "puzzles-done");

  // The next set has none of today's puzzles.
  await page.getByRole("button", { name: "More puzzles" }).click();
  await place(page, "Puzzle 1 of 5");
  await expect(main.getByText("He go to market")).toBeHidden();
  await expect(page.getByText(SLIPS[0].said)).toBeVisible();

  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(points).toHaveText(`${pointsOf(after)} points so far`);
  await showsQuests(page, after);
  await page.getByRole("link", { name: "Progress", exact: true }).click();
  await page.getByRole("link", { name: /See all badges/ }).click();
  await expect(page.getByRole("heading", { name: /^\d+ of 18 badges$/ })).toBeVisible();
  const speaking = page.getByRole("region", { name: "Speaking" });
  await expect(speaking.getByRole("listitem").filter({ hasText: "First words" })).toContainText("Earned");
  await picture(page, "badges");
});

test("a lost answer can be saved again, and a learner who cannot speak gets another puzzle", async ({ page, context }) => {
  await makeLearner("esha");
  await signIn(context, "esha");
  await page.goto("/puzzles");
  await place(page, "Puzzle 1 of 5");
  await expect(page.getByText("Many people say:")).toBeVisible();
  await page.route("**/api/puzzles/*", (route) => route.abort(), { times: 1 });
  await page.getByRole("button", { name: "Show me" }).click();
  await expect(page.getByText("Your answer was not saved.")).toBeVisible();
  await page.getByRole("button", { name: "Save it again" }).click();
  await expect(page.getByText("Your answer was not saved.")).toBeHidden();
  await next(page);
  for (let i = 2; i <= 4; i++) {
    await place(page, `Puzzle ${i} of 5`);
    const showMe = page.getByRole("button", { name: "Show me" });
    if (await showMe.isVisible()) await showMe.click();
    else {
      await page.getByRole("radio").first().check();
      await checkAnswer(page);
    }
    await next(page);
  }
  await expect(page.getByRole("heading", { name: "Say it aloud" })).toBeVisible();
  await page.getByRole("button", { name: "I can’t speak now" }).click();
  await place(page, "Puzzle 5 of 5");
  await page.getByRole("radio").first().check();
  await checkAnswer(page);
  await next(page);
  await expect(page.getByRole("heading", { name: /of 5 right/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "More puzzles" })).toBeVisible();
  const [{ count }] = (await query(`SELECT COUNT(*)::int AS "count" FROM "puzzle_answer" WHERE "userId" = 'esha'`)) as { count: number }[];
  expect(count).toBe(5);
});

test("Today counts practice from another tab, and says when the quests are new", async ({ page, context }) => {
  await makeLearner("farid");
  await signIn(context, "farid");
  const today = dayIn(ZONE, new Date());
  const yesterday = dayFrom(dayNumber(today) - 1);
  const speak = async (id: string, day: string) => {
    await query(`INSERT INTO "conversation" ("id","userId","topic","partner","day") VALUES ($1,'farid','food','anu',$2)`, [id, yesterday]);
    await query(`INSERT INTO "turn" ("id","conversationId","position","speaker","text","speechMs","words","day") VALUES ($1,$1,1,'learner','I like rice',200000,300,$2)`, [id, day]);
  };
  await speak("farid1", yesterday);
  await page.goto("/today");
  const plan = page.getByRole("region", { name: "Today’s three quests" });
  await showsQuests(page, emptyDay(today));
  const news = plan.getByText("These are new for today. Yesterday you finished");
  const spoken = { answers: 1, speechMs: 200_000, longestMs: 200_000, full: 1, topics: ["food"] };
  const finished = (day: string) => questsDone({ ...emptyDay(day), ...spoken });
  await expect(news).toHaveCount(finished(yesterday) ? 1 : 0);
  await picture(page, "today-new-quests");

  // A talk that began yesterday went on after midnight, in another tab.
  await speak("farid2", today);
  await page.waitForTimeout(3100);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await showsQuests(page, { ...emptyDay(today), ...spoken });
  await expect(news).toHaveCount(finished(yesterday) && !finished(today) ? 1 : 0);
});

test("quests need sign-in, and the routes refuse bad requests", async ({ page, context, request }) => {
  await page.goto("/quests");
  await expect(page).toHaveURL(/\/sign-in/);
  expect((await request.post("/api/puzzles/gap-g1", { data: { answer: "went" } })).status()).toBe(401);
  await makeLearner("esha2");
  await query(`UPDATE "user" SET "email" = 'farah@example.com' WHERE "id" = 'esha2'`);
  await signIn(context, "esha2");
  expect((await page.request.post("/api/puzzles/gap-g1", { data: { answer: 5 } })).status()).toBe(400);
  expect((await page.request.post("/api/puzzles/gap-nothing", { data: { answer: "went" } })).status()).toBe(404);
  expect((await page.request.post("/api/puzzles/say-m1/say", { data: "not a recording" })).status()).toBe(400);
});
