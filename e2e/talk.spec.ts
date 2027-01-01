import { expect, test } from "@playwright/test";
import { APP, makeLearner, query, signIn } from "./learners";

test.use({ baseURL: APP });

const REPLY = "That sounds useful. Who did you build it for?";

test("talks by itself, offers help, and ends with a report", async ({ page, context }) => {
  await makeLearner("tara");
  await signIn(context, "tara");
  await page.goto("/start");
  await expect(page).toHaveURL(/\/welcome$/);
  await page.goto("/talk");
  await expect(page.getByRole("button", { name: "Talk to Anu about my day" })).toBeVisible();
  await page.screenshot({ path: "test-results/talk-topics.png", fullPage: true });
  await page.getByRole("radio", { name: /^Dev/ }).check();
  await page.getByRole("button", { name: "Talk to Dev about my day" }).click();
  await expect(page).toHaveURL(/\/talk\/\w+$/);
  await expect(page.getByTestId("partner-line")).toContainText("day");

  // The microphone opens without a click once the partner has spoken.
  const done = page.getByRole("button", { name: "I’m done" });
  await expect(done).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Help me start" }).click();
  await expect(page.getByTestId("help")).toContainText("My day is going…");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "test-results/talk.png", fullPage: true });
  await done.click();
  await expect(page.getByTestId("partner-line")).toHaveText(REPLY);
  await expect(page.getByTestId("spoken")).toHaveText("You have spoken for 1 min 10 sec");
  await expect(page.getByTestId("help")).toBeHidden();

  // The next turn starts by itself too. A reload keeps the talk.
  await expect(done).toBeVisible({ timeout: 10_000 });
  await page.reload();
  await expect(page.getByTestId("partner-line")).toHaveText(REPLY);
  await page.getByText("What we said so far").click();
  await expect(page.getByText("I built the payment screen for a shopping app.")).toBeVisible();

  // Azure's sound check has no stand-in, so its result is put in the database.
  await query(`UPDATE "turn" SET "sounds" = '{"score":85,"checked":20,"weak":[{"word":"payment","score":30}]}' WHERE "speaker" = 'learner' AND "conversationId" IN (SELECT "id" FROM "conversation" WHERE "userId" = 'tara')`);
  await page.getByRole("button", { name: "End the talk" }).click();
  await expect(page.getByRole("heading", { name: "You explained your app clearly." })).toBeVisible();
  await expect(page.getByText("You spoke for 1 min 10 sec.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Change these two things first" })).toContainText("Say: I have built the payment screen");

  // The details are closed at first, so the report is short.
  const part = (id: string) => page.locator(`#${id}`);
  const open = (id: string) => part(id).locator("summary").first().click();
  const grammar = part("grammar").getByText("I have built the payment screen");
  await expect(grammar).toBeHidden();
  await page.screenshot({ path: "test-results/talk-report-closed.png", fullPage: true });

  // The mistakes are marked in the talk and explained under the answer, and invented ones are not shown.
  const talk = part("conversation");
  await expect(talk.getByRole("link")).toHaveText([/I built the payment screen.*1/, /a shopping app.*2/]);
  await expect(talk.getByText("I made the payment screen for an online shopping app.")).toBeVisible();
  // A marked mistake opens its explanation.
  await expect(talk.locator("#mistake-1")).toBeHidden();
  await talk.getByRole("link").first().click();
  await expect(talk.locator("#mistake-1")).toBeInViewport();
  // It gives the words of the natural way, and not another correction.
  const reasons = talk.locator("details li");
  await expect(reasons.first()).toHaveText(/1You said: I built the payment screenI made the payment screenMade is the everyday word here\./);
  await expect(reasons).toHaveCount(2);
  await talk.screenshot({ path: "test-results/talk-why.png" });
  await open("grammar");
  await expect(grammar).toBeVisible();
  // Opening one area closes the one before.
  await open("vocabulary");
  await expect(part("vocabulary").getByText("an online shopping app")).toBeVisible();
  await expect(grammar).toBeHidden();
  await open("confidence");
  await expect(part("confidence").getByText("70 seconds on average")).toBeVisible();
  await expect(page.getByText("This must never be shown")).toBeHidden();

  // The mentor talks through every part without another click.
  await page.getByRole("button", { name: "Listen to Kavya" }).click();
  await expect(page.getByTestId("mentor-part")).toHaveText("Part 1 of 4: Hello");
  await expect(page.getByTestId("mentor-part")).toHaveText("Part 2 of 4: Finished work", { timeout: 10_000 });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.screenshot({ path: "test-results/talk-report.png", fullPage: true });
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByTestId("mentor-part")).toHaveText("Part 3 of 4: Words to say clearly");
  await expect(page.getByRole("region", { name: "Words to say clearly" }).getByText("say PAY-ment")).toBeVisible();
  await talk.getByRole("button", { name: "Hear myself" }).click();
  await expect(talk.getByRole("button", { name: "Stop" })).toBeVisible();

  // The report is stored, and opens again from the Reports page.
  await page.getByRole("link", { name: "All my reports" }).click();
  await page.getByRole("link", { name: /My day with Dev/ }).click();
  // It remembers where the lesson was stopped, until the page is loaded again.
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Listen to Kavya" })).toBeVisible();
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await page.screenshot({ path: "test-results/talk-report-phone.png", fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });

  await page.getByRole("link", { name: "Talk again" }).click();
  await expect(page.getByText("The learner is building a shopping app.")).toBeVisible();
  await expect(page.getByRole("link", { name: /My day/ })).toContainText("1 min 10 sec of speaking");
  await page.getByRole("button", { name: "Forget all of this" }).click();
  await expect(page.getByText("The learner is building a shopping app.")).toBeHidden();
  expect(await query('SELECT 1 FROM "memory" WHERE "userId" = $1', ["tara"])).toHaveLength(0);
});

test("a failed reply keeps what was said, and turning off automatic listening waits", async ({ page, context }) => {
  await makeLearner("ishan");
  await signIn(context, "ishan");
  await page.goto("/talk");
  await page.getByRole("button", { name: /^Food/ }).click();
  const done = page.getByRole("button", { name: "I’m done" });
  await expect(done).toBeVisible({ timeout: 10_000 });
  await page.getByLabel(/Keep the talk going by itself/).uncheck();
  await page.route("**/api/talk/*", (route) => route.fulfill({ status: 503, json: { message: "Gemini did not answer." } }));
  await page.waitForTimeout(1200);
  await done.click();
  await expect(page.getByText("Gemini did not answer.")).toBeVisible();
  await page.unroute("**/api/talk/*");
  await page.getByRole("button", { name: "Send it again" }).click();
  await expect(page.getByTestId("partner-line")).toHaveText(REPLY);
  await expect(page.getByText("Press Speak when you are ready")).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(800);
  await expect(done).toBeHidden();
});

test("other people cannot open a talk", async ({ page, context, request }) => {
  await makeLearner("owner");
  await makeLearner("visitor");
  await query('INSERT INTO "conversation" ("id","userId","topic","partner","day") VALUES ($1,$2,$3,$4,$5)', ["owners-talk", "owner", "day", "anu", "2026-12-26"]);
  await query('INSERT INTO "turn" ("id","conversationId","position","speaker","text") VALUES ($1,$2,0,$3,$4)', ["owners-turn", "owners-talk", "partner", "A private line"]);
  expect((await request.get("/api/voice/turn/owners-turn")).status()).toBe(401);
  await signIn(context, "visitor");
  await query('INSERT INTO "correction" ("id","userId","conversationId","said","better","reason") VALUES ($1,$2,$3,$4,$5,$6)', ["owners-fix", "owner", "owners-talk", "a", "b", "c"]);
  expect((await page.request.get("/api/voice/correction/owners-fix")).status()).toBe(404);
  expect((await page.request.post("/api/talk/owners-talk/report")).status()).toBe(404);
  await page.goto("/talk/owners-talk");
  await expect(page.getByText("A private line")).toBeHidden();
  expect((await page.request.get("/api/voice/turn/owners-turn")).status()).toBe(404);
});

test("one tap on Today starts a talk, and Progress shows how the numbers changed", async ({ page, context }) => {
  await makeLearner("gita");
  await signIn(context, "gita");
  const day = (from: number) => new Date(Date.now() + from * 86_400_000).toISOString().slice(0, 10);
  await query(`INSERT INTO "profile" ("userId","targetRole","interviewDate","dailyMinutes","fillerWords","updatedAt") VALUES ('gita','Tester',$1,20,'{}',now())`, [day(12)]);
  await page.goto("/progress");
  await expect(page.getByText("Your numbers appear here after your first talk")).toBeVisible();
  for (const [i, pauses] of [9, 7, 8, 5, 4].entries()) {
    await query(`INSERT INTO "conversation" ("id","userId","topic","partner","day","startedAt","report") VALUES ($1,'gita','food','dev',$2,$3,'{}')`, [`gita${i}`, day(i - 5), new Date(Date.now() + (i - 5) * 86_400_000)]);
    await query(`INSERT INTO "turn" ("id","conversationId","position","speaker","text","speechMs","words","longPauses") VALUES ($1,$2,1,'learner','I like rice',60000,120,$3)`, [`gita${i}t`, `gita${i}`, pauses]);
  }

  await page.reload();
  await expect(page.getByRole("region", { name: "Work on this next" })).toContainText("Long pauses: 5.7 a minute");
  await expect(page.getByRole("heading", { name: "You pause less" })).toBeVisible();
  await expect(page.getByRole("list", { name: /^Practice days since/ }).getByRole("listitem").filter({ hasText: "practised" })).toHaveCount(5);
  await page.getByText("Show these numbers as a table").click();
  await expect(page.getByRole("row", { name: /Long pauses/ })).toContainText("95.73 or fewer");
  const chart = page.getByRole("img", { name: /^Long pauses/ });
  await chart.hover({ position: { x: 40, y: 60 } });
  await expect(page.getByRole("status")).toContainText("9 a minute");
  await chart.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("status")).toContainText("7 a minute");
  await page.screenshot({ path: "test-results/progress.png", fullPage: true });

  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page.getByTestId("countdown")).toContainText("0 of 2 in the last 7 days");
  await page.screenshot({ path: "test-results/today.png", fullPage: true });
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/today", "/progress"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 2 }).nth(2)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
    await page.screenshot({ path: `test-results${path}-phone.png`, fullPage: true });
  }
  await page.goto("/today");
  await page.getByRole("button", { name: "Talk with Dev" }).click();
  await expect(page).toHaveURL(/\/talk\/\w+$/);
  await expect(page.getByRole("main", { name: "Talk with Dev" })).toBeVisible();
});
