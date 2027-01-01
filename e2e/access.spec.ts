import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import type { AxeResults } from "axe-core";
import { APP, makeLearner, query, signIn } from "./learners";

test.use({ baseURL: APP });

/** Looks for weak contrast, missing names, a wrong order of headings and more. */
async function problems(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(await readFile("node_modules/axe-core/axe.min.js", "utf8"));
  const { violations } = await page.evaluate(() => (window as unknown as { axe: { run: () => Promise<AxeResults> } }).axe.run());
  return violations.flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.target.join(" ")}`));
}

const PUBLIC = ["/", "/sign-in", "/privacy", "/no-such-page"];
const PRIVATE = [
  "/today", "/talk", "/interview", "/rounds", "/stories", "/stories/new", "/questions", "/puzzles", "/progress",
  "/reports", "/badges", "/baseline", "/profile", "/settings", "/sounds", "/sound-test",
];

test("people can read and use every page with a screen reader", async ({ page, context }) => {
  test.slow();
  for (const path of PUBLIC) {
    await page.goto(path);
    expect(await problems(page), path).toEqual([]);
  }
  await makeLearner("uma");
  await signIn(context, "uma");
  await query(`INSERT INTO "profile" ("userId","targetRole","dailyMinutes","fillerWords","updatedAt") VALUES ('uma','Tester',20,'{like}',now())`);
  for (const path of PRIVATE) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await problems(page), path).toEqual([]);
  }
});

test("the keyboard can jump over the menu", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to the page" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("main").getByRole("link").first()).toBeFocused();
});

test("nothing is cut off on the smallest phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of PUBLIC) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
  }
});
