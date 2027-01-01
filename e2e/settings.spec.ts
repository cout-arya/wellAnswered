import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { usageDay } from "../src/lib/usage/limits";
import { APP, makeLearner, query, signIn } from "./learners";

test.use({ baseURL: APP });
test.describe.configure({ mode: "serial" });

const overflow = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;

test.beforeEach(async ({ context }) => {
  await makeLearner("kiran");
  await signIn(context, "kiran");
  await query(`INSERT INTO "profile" ("userId","targetRole","dailyMinutes","fillerWords","updatedAt") VALUES ('kiran','Tester',20,'{like}',now())`);
});

test("text size and movement stay after a reload, and fit every width", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("radio", { name: "Largest" }).check();
  await page.getByRole("switch", { name: "Less movement" }).check();
  await page.reload();
  await expect(page.getByRole("radio", { name: "Largest" })).toBeChecked();
  await expect(page.getByRole("switch", { name: "Less movement" })).toBeChecked();
  const html = page.locator("html");
  await expect(html).toHaveCSS("font-size", "20px");
  await expect(page.getByRole("button", { name: "Sign out" })).toHaveCSS("transition-duration", "0s");
  const knob = page.getByRole("switch", { name: "Less movement" });
  expect(await knob.evaluate((e) => getComputedStyle(e, "::after").transitionDuration)).toBe("0s");
  for (const width of [360, 1024, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    for (const path of ["/settings", "/profile", "/today", "/talk", "/interview", "/progress", "/puzzles"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(await page.evaluate(overflow), `${path} at ${width}`).toBe(0);
    }
    await page.goto("/settings");
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
    await page.screenshot({ path: `test-results/settings-largest-${width}.png`, fullPage: true });
  }
});

test("a partner speaks at the chosen speed, and waits when listening is off", async ({ page }) => {
  await query('INSERT INTO "conversation" ("id","userId","topic","partner","day") VALUES (\'kirans-talk\',\'kiran\',\'food\',\'anu\',$1)', [usageDay()]);
  await query('INSERT INTO "turn" ("id","conversationId","position","speaker","text") VALUES (\'kirans-turn\',\'kirans-talk\',0,\'partner\',\'What did you eat?\')');
  await page.addInitScript(() => {
    const voices: HTMLAudioElement[] = ((window as unknown as { voices: HTMLAudioElement[] }).voices = []);
    const Original = window.Audio;
    window.Audio = function (src?: string) {
      const audio = new Original(src);
      voices.push(audio);
      return audio;
    } as unknown as typeof Audio;
  });
  await page.goto("/settings");
  await page.getByRole("radio", { name: "Slower" }).check();
  await page.getByRole("switch", { name: "Listen by itself" }).uncheck();
  await page.goto("/talk/kirans-talk");
  await expect(page.getByRole("button", { name: "Speak", exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { voices: HTMLAudioElement[] }).voices[0].playbackRate)).toBe(0.85);
  await page.waitForTimeout(1500);
  await expect(page.getByRole("button", { name: "I’m done" })).toHaveCount(0);
});

test("practice time, memories and recordings change at once", async ({ page }) => {
  await query(`INSERT INTO "memory" ("id","userId","text") VALUES ('k1','kiran','Kiran likes tea.'),('k2','kiran','Kiran has a dog.')`);
  await page.goto("/settings");
  await page.getByRole("radio", { name: "30 min" }).check();
  await expect.poll(() => query(`SELECT "dailyMinutes" FROM "profile" WHERE "userId" = 'kiran'`)).toEqual([{ dailyMinutes: 30 }]);
  await expect(page.getByRole("radio", { name: "30 min" })).toBeChecked();

  await page.getByRole("button", { name: "Forget: Kiran likes tea." }).click();
  await expect(page.getByText("Kiran likes tea.")).toHaveCount(0);
  await expect(page.getByText("Kiran has a dog.")).toBeVisible();

  await expect(page.getByText("There are none in this browser.")).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("answers");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction("recordings", "readwrite");
          tx.objectStore("recordings").put(new Blob(["sound"]), "an-answer");
          tx.oncomplete = () => { open.result.close(); resolve(); };
        };
      }),
  );
  await page.reload();
  await expect(page.getByText("1 recording lets you hear yourself")).toBeVisible();
  await page.getByRole("button", { name: "Delete recordings" }).click();
  await page.getByRole("button", { name: "Keep them" }).click();
  await page.getByRole("button", { name: "Delete recordings" }).click();
  await page.getByRole("button", { name: "Delete them" }).click();
  await expect(page.getByText("Your recordings are deleted.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("There are none in this browser.")).toBeVisible();
});

test("a copy of the data holds this learner's words, and no keys or other people", async ({ page, browser }) => {
  await makeLearner("other");
  await query(`INSERT INTO "memory" ("id","userId","text") VALUES ('k3','kiran','Kiran plays chess.'),('o1','other','A secret of someone else.')`);
  await page.goto("/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^wellanswered-\d{4}-\d{2}-\d{2}\.json$/);
  const text = await readFile(await download.path(), "utf8");
  const data = JSON.parse(text);
  expect(data.account.email).toBe("kiran@example.com");
  expect(data.profile.targetRole).toBe("Tester");
  expect(data.remembered).toMatchObject([{ text: "Kiran plays chess." }]);
  expect(text).not.toContain("someone else");
  const [{ token }] = (await query(`SELECT "token" FROM "session" WHERE "userId" = 'kiran'`)) as { token: string }[];
  expect(text).not.toContain(token);

  const stranger = await browser.newContext({ baseURL: APP });
  expect((await stranger.request.get("/api/my-data")).status()).toBe(401);
  await stranger.close();
});

test("words that are said too often can be added and removed", async ({ page }) => {
  await page.goto("/profile");
  await page.getByRole("button", { name: "Remove like" }).click();
  const word = page.getByRole("textbox", { name: "Another word" });
  await word.fill("You Know");
  await word.press("Enter");
  await expect(page.getByRole("button", { name: "Remove you know" })).toBeVisible();
  // A word that was typed but not added is saved too.
  await word.fill("so");
  await page.getByRole("button", { name: "Save only" }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove so" })).toBeVisible();
  expect(await query(`SELECT "fillerWords" FROM "profile" WHERE "userId" = 'kiran'`)).toEqual([{ fillerWords: ["you know", "so"] }]);
});

test("an address that does not exist says so", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "There is nothing at this table" })).toBeVisible();
  await page.getByRole("link", { name: "Go to Today" }).click();
  await expect(page).toHaveURL(/\/today$/);
});
