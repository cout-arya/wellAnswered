import { expect, test, type Page } from "@playwright/test";
import { MOUTH } from "../tests/azure-voice.mjs";
import { APP, makeLearner, query, signIn } from "./learners";

test.use({ baseURL: APP });

const done = (page: Page) => page.getByRole("button", { name: "I’m done" });
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
async function fitsPhone(page: Page, name: string) {
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await overflow(page), name).toBe(0);
  await page.screenshot({ path: `test-results/${name}-phone.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
}

test("an interview follows its plan, then gives advice and compares a new try", async ({ page, context }) => {
  test.setTimeout(75_000);
  await makeLearner("leela");
  await signIn(context, "leela");
  await page.goto("/talk");
  await page.getByRole("link", { name: "Interviews" }).click();
  await expect(page.getByText("first to be asked about your own work")).toBeVisible();
  await page.screenshot({ path: "test-results/interview-setup.png", fullPage: true });
  await fitsPhone(page, "interview-setup");
  await page.getByLabel(/Friendly HR/i).check();
  // The mouth follows the voice, so its positions are asked for with the first line.
  const lips = page.waitForResponse((response) => response.url().includes("/mouth/"));
  await page.getByRole("button", { name: "Start interview" }).click();
  await expect(page).toHaveURL(/\/interview\/\w+$/);
  expect(await (await lips).json()).toEqual(MOUTH);
  await expect(page.getByTestId("face")).toHaveAttribute("data-moving", "true");
  const line = page.getByTestId("partner-line");
  await expect(line).toContainText("I'm Nisha");
  await expect(line).toContainText("Tell me about yourself.");
  await expect(page.getByTestId("progress")).toHaveText("Question 1 of 3, HR");

  // The first answer gets a follow-up, and the next one moves on.
  await expect(done(page)).toBeVisible({ timeout: 10_000 });
  // The camera is off until it is wanted, and its picture is shown only here.
  await expect(page.getByLabel("You", { exact: true })).toBeHidden();
  await page.getByRole("button", { name: "Camera on" }).click();
  const myself = page.getByLabel("You", { exact: true });
  await expect.poll(() => myself.evaluate((video: HTMLVideoElement) => video.videoWidth)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Help me answer" }).click();
  await expect(page.getByTestId("help")).toContainText("Your answer in one sentence");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "test-results/interview.png", fullPage: true });
  await fitsPhone(page, "interview");
  await page.getByRole("button", { name: "Camera off" }).click();
  await expect(myself).toBeHidden();
  await done(page).click();
  await expect(line).toHaveText("I see. What was the result?");
  await expect(page.getByTestId("progress")).toHaveText("Question 1 of 3, HR");
  await expect(done(page)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1200);
  await done(page).click();
  await expect(page.getByTestId("progress")).toHaveText("Question 2 of 3, Project");

  // The question can be hidden, and stays hidden after a reload.
  await page.getByLabel(/Hide the questions/).check();
  await expect(line).toBeHidden();
  await page.reload();
  await expect(page.getByText("The question is hidden")).toBeVisible();
  await page.getByLabel(/Hide the questions/).uncheck();
  await expect(line).toContainText("I see.");

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "End interview" }).click();
  await expect(page.getByRole("heading", { name: "Change this first" })).toBeVisible({ timeout: 15_000 });
  const fixes = page.getByRole("region", { name: "Change this first" });
  await expect(fixes).toContainText("Say what changed");
  await expect(fixes).toContainText("you said: “I built the payment screen”");
  await expect(page.getByText("This must never be shown")).toBeHidden();
  await expect(page.getByRole("region", { name: "How you did" })).toContainText("0 of 1 question answered fully");
  const answers = page.locator("#answers");
  await answers.getByRole("heading", { name: /^Your answers/ }).click();
  await expect(answers.getByRole("listitem").filter({ hasText: "Question 2" })).toHaveCount(0);
  await expect(answers).toContainText("Partly answered. Say what happened in the end.");
  await expect(answers).toContainText("add your own true fact");
  await expect(page.getByRole("button", { name: "Listen to Kavya" })).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: "test-results/interview-report.png", fullPage: true });

  await answers.getByRole("button", { name: "Try this answer again" }).click();
  await page.waitForTimeout(1300);
  await done(page).click();
  await expect(page.getByTestId("retry")).toContainText("You named the app.");
  await expect(page.getByTestId("retry").getByRole("row", { name: /Length/ })).toContainText("70 seconds");
  await expect(answers.getByRole("button", { name: "Hear myself" })).toBeVisible();
  await page.screenshot({ path: "test-results/interview-retry.png", fullPage: true });
  await fitsPhone(page, "interview-report");

  await page.getByRole("link", { name: "All my reports" }).click();
  await page.getByRole("link", { name: /Interview: Full interview/ }).click();
  // The part that was open stays open.
  await expect(page.getByTestId("retry")).toBeVisible();
  // An interview never opens as an everyday talk.
  const id = page.url().split("/").at(-1);
  await page.goto(`/talk/${id}`);
  await expect(page).toHaveURL(`/interview/${id}`);
});

test("a call works without a camera and without lip positions", async ({ page, context }) => {
  await makeLearner("jaya");
  await signIn(context, "jaya");
  await page.addInitScript(() => {
    const devices = navigator.mediaDevices;
    const open = devices.getUserMedia.bind(devices);
    devices.getUserMedia = (wish) => (wish?.video ? Promise.reject(new DOMException("", "NotAllowedError")) : open(wish));
  });
  await page.route("**/mouth/**", (route) => route.fulfill({ status: 404, json: {} }));
  await page.goto("/interview");
  await page.getByLabel(/Strict manager/i).check();
  await page.getByRole("button", { name: "Start interview" }).click();
  await expect(page.getByAltText("Mr. Rao, an AI interviewer")).toBeVisible();
  await page.getByRole("button", { name: "Camera on" }).click();
  await expect(page.getByText("The camera is blocked.")).toBeVisible();
  await expect(done(page)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1200);
  await done(page).click();
  await expect(page.getByTestId("partner-line")).toHaveText("I see. What was the result?");
});

test("three rounds of one question end with numbers and feedback", async ({ page, context }) => {
  await makeLearner("arun");
  await signIn(context, "arun");
  await page.goto("/rounds");
  await page.getByRole("button", { name: "Practise Tell me about yourself." }).click();
  await expect(page).toHaveURL(/\/rounds\/\w+$/);
  await expect(page.getByText("seconds to think")).toBeVisible();
  await page.getByLabel("Keyword 1").fill("payments");
  for (const [round, time] of [[1, "1:59"], [2, "1:29"], [3, "0:59"]] as const) {
    await page.getByRole("button", { name: `Start round ${round}` }).click();
    await expect(page.getByRole("timer")).toHaveText(time);
    if (round === 2) {
      await expect(page.getByLabel("Keyword 1")).toHaveValue("payments");
      await page.screenshot({ path: "test-results/rounds.png", fullPage: true });
    }
    await done(page).click();
  }
  await expect(page.getByRole("row", { name: /Speaking speed/ })).toContainText("85 words a minute");
  await expect(page.getByRole("region", { name: "Your answer" })).toContainText("Partly answered");
  await expect(page.getByRole("button", { name: "Hear myself" })).toHaveCount(3);
  await page.screenshot({ path: "test-results/rounds-report.png", fullPage: true });
  await fitsPhone(page, "rounds-report");
  await page.goto("/rounds");
  await expect(page.getByRole("link", { name: /Tell me about yourself.*finished/ })).toBeVisible();
});

test("a story is told aloud, completed by hand and practised", async ({ page, context }) => {
  await makeLearner("zoya");
  await signIn(context, "zoya");
  await page.goto("/stories");
  await expect(page.getByTestId("count")).toHaveText("0 of 6 stories ready");
  await page.getByRole("link", { name: /Work I am proud of/ }).click();
  await page.getByRole("button", { name: "Tell my story" }).click();
  await page.waitForTimeout(1300);
  await done(page).click();
  await expect(page.getByLabel("Situation")).toHaveValue("Our shopping app had no way to pay.");
  await expect(page.getByText("What changed after that?")).toBeVisible();

  // The missing part has to be added before saving, and nothing typed is lost.
  await page.getByLabel("Name of the story").fill("My payment screen");
  await page.getByRole("button", { name: "Save my story" }).click();
  await expect(page.getByText("Add the result.")).toBeVisible();
  await expect(page.getByLabel("Name of the story")).toHaveValue("My payment screen");
  await page.screenshot({ path: "test-results/story.png", fullPage: true });
  await fitsPhone(page, "story");
  await page.getByLabel("Result").fill("People could pay without calling us.");
  await page.getByRole("button", { name: "Save my story" }).click();
  await expect(page).toHaveURL(/\/stories$/);
  await expect(page.getByTestId("count")).toHaveText("1 of 6 stories ready");
  await page.screenshot({ path: "test-results/stories.png", fullPage: true });
  await fitsPhone(page, "stories");

  await page.getByRole("link", { name: "Edit My payment screen" }).click();
  await page.getByLabel("Result").fill("Sales went up.");
  await page.getByRole("button", { name: "Save my story" }).click();
  await expect(page.getByRole("definition").filter({ hasText: "Sales went up." })).toBeVisible();

  await page.getByRole("button", { name: "Practise My payment screen" }).click();
  await expect(page.getByRole("heading", { name: "Tell me about a time you were proud of your work." })).toBeVisible();
  await expect(page.getByRole("group").getByText("Sales went up.")).toBeVisible();

  // Another learner cannot open it.
  const [{ id }] = (await query('SELECT "id" FROM "story" WHERE "userId" = $1', ["zoya"])) as { id: string }[];
  await makeLearner("visitor");
  await signIn(context, "visitor");
  expect((await page.request.get(`/api/voice/story/${id}`)).status()).toBe(404);
  await page.goto(`/stories/${id}`);
  await expect(page.getByLabel("Result")).toBeHidden();
});
