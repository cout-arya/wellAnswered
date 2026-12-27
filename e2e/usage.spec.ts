import { expect, test, type Page } from "@playwright/test";
import { usageDay } from "../src/lib/usage/limits";
import { APP, makeLearner, query, signIn } from "./learners";

test.use({ baseURL: APP });
test.describe.configure({ mode: "serial" });

async function picture(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png`, fullPage: true });
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), name).toBe(0);
  await page.screenshot({ path: `test-results/${name}-phone.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
}

/** Speaks one answer in the talk that is open. */
async function answer(page: Page) {
  const done = page.getByRole("button", { name: "I’m done" });
  await expect(done).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1200);
  await done.click();
}

test("a talk is counted for the learner and for each service", async ({ page, context }) => {
  await makeLearner("hari");
  await signIn(context, "hari");
  await page.goto("/talk");
  await page.getByRole("button", { name: /^Food/ }).click();
  await answer(page);
  await expect(page.getByTestId("spoken")).toHaveText("You have spoken for 1 min 10 sec");
  const read = async () => (await query('SELECT "speechMs", "requests" FROM "usage" WHERE "userId" = \'hari\'')) as { speechMs: number; requests: number }[];
  await expect.poll(async () => (await read())[0]?.speechMs).toBeGreaterThan(60_000);
  expect((await read())[0].requests).toBeGreaterThanOrEqual(2);
  for (const service of ["deepgram", "gemini-3.1-flash-lite", "azure-voice"]) {
    expect(await query('SELECT 1 FROM "service_use" WHERE "service" = $1', [service]), service).toHaveLength(1);
  }
});

test("a learner at the limit is told why, and cannot open the owner's page", async ({ page, context }) => {
  await makeLearner("indu");
  await signIn(context, "indu");
  await query('INSERT INTO "usage" ("userId","day","speechMs","requests") VALUES (\'indu\',$1,1200000,40)', [usageDay()]);
  await query('INSERT INTO "conversation" ("id","userId","topic","partner","day") VALUES (\'indus-talk\',\'indu\',\'food\',\'anu\',$1)', [usageDay()]);
  await query('INSERT INTO "turn" ("id","conversationId","position","speaker","text") VALUES (\'indus-turn\',\'indus-talk\',0,\'partner\',\'What did you eat?\')');

  // A talk that was already open does not lose what was said without a word.
  await page.goto("/talk/indus-talk");
  await page.getByRole("button", { name: "Speak", exact: true }).click();
  await answer(page);
  await expect(page.getByRole("alert").filter({ hasText: "You have used your 20 speaking minutes for today" })).toBeVisible();

  for (const path of ["/today", "/talk", "/interview", "/rounds", "/baseline"]) {
    await page.goto(path);
    await expect(page.getByText("That is all for today"), path).toBeVisible();
  }
  await page.goto("/talk");
  await expect(page.getByText("That is all for today")).toBeVisible();
  await expect(page.getByRole("button", { name: "Talk about my day" })).toHaveCount(0);
  await picture(page, "limit-reached");
  await page.goto("/settings");
  await expect(page.getByRole("region", { name: "Today’s use" })).toContainText("20 min of 20 speaking minutes");
  await expect(page.getByRole("link", { name: "Usage" })).toHaveCount(0);
  await picture(page, "settings-use");
  await page.goto("/usage");
  await expect(page.getByText("Only the owner of the app can see this page.")).toBeVisible();
  await expect(page.getByText("hari@example.com")).toHaveCount(0);
});

test("the owner sees the numbers and can change the limits", async ({ page, context }) => {
  await makeLearner("boss");
  await signIn(context, "boss");
  await page.goto("/settings");
  await expect(page.getByText("you have no daily limit")).toBeVisible();
  await page.getByRole("link", { name: "Usage" }).click();
  await expect(page.getByRole("row", { name: /indu@example.com/ })).toContainText("20 min");
  await expect(page.getByRole("listitem").filter({ hasText: "Azure voices" })).toContainText("of 5,00,000 characters this month");
  await picture(page, "usage");
  await page.getByRole("spinbutton", { name: "Speaking minutes a day" }).fill("700");
  await page.getByRole("button", { name: "Save the limits" }).click();
  await expect(page.getByText("Use 600 or fewer.")).toBeVisible();
  await page.getByRole("spinbutton", { name: "Speaking minutes a day" }).fill("25");
  await page.getByRole("button", { name: "Save the limits" }).click();
  await expect(page.getByText("Saved. The new limits")).toBeVisible();
  expect(await query('SELECT "minutes", "requests" FROM "limits"')).toEqual([{ minutes: 25, requests: 300 }]);
});

test("the usage page needs sign-in", async ({ page }) => {
  await page.goto("/usage");
  await expect(page).toHaveURL(/\/sign-in$/);
});
