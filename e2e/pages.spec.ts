import { expect, test } from "@playwright/test";
import { APP } from "./learners";

test("the home page leads to practice without an account", async ({ page }) => {
  await page.goto("/");
  await page.screenshot({ path: "test-results/home.png", fullPage: true });
  await page.getByRole("link", { name: "Start talking" }).click();
  await expect(page.getByTestId("drill")).toHaveText("a system shutdown");
  await page.goto("/sign-in");
  await expect(page.getByText("Sign-in is not set up yet.")).toBeVisible();
});

test("the pages say what the test of a new version online looks for", async ({ request }) => {
  // The same words as in .github/workflows/new-version.yml. Without them, a new version never goes online.
  for (const [base, path, words] of [["", "/", "like you talk to friends"], [APP, "/sign-in", "Continue with Google"], ["", "/privacy", "Delete everything"]]) {
    expect(await (await request.get(base + path)).text(), path).toContain(words);
  }
});

test("a drill is still there after visiting another page", async ({ page }) => {
  await page.goto("/sounds");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByTestId("drill")).toHaveText("session storage");
  await page.getByRole("link", { name: "Profile and settings" }).click();
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("drill")).toHaveText("session storage");
});

test("every page fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const blocked: string[] = [];
  page.on("console", (message) => message.text().includes("Content Security Policy") && blocked.push(message.text()));
  for (const path of ["/", "/sign-in", "/privacy", "/sounds", "/sound-test", "/settings", "/usage", "/profile", "/welcome", "/questions", "/today", "/progress", "/puzzles", "/badges"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(0);
    if (path === "/") await page.screenshot({ path: "test-results/home-phone.png", fullPage: true });
  }
  // The security rules allow everything that the app itself needs.
  expect(blocked).toEqual([]);
});

test("every answer carries the security rules, and a foreign script is refused", async ({ page }) => {
  for (const path of ["/", "/api/health", "/today"]) {
    const headers = (await page.request.get(path)).headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
  await page.route("https://example.com/**", (route) => route.fulfill({ contentType: "text/javascript", body: "window.stolen = true" }));
  await page.goto("/");
  await page.evaluate(() => new Promise((done) => {
    const script = document.createElement("script");
    script.src = "https://example.com/bad.js";
    script.onload = script.onerror = done;
    document.head.append(script);
  }));
  expect(await page.evaluate(() => "stolen" in window)).toBe(false);
});

test("the ready check names what is missing, and passes when everything is there", async ({ request }) => {
  const without = await request.get("/api/ready");
  expect(without.status()).toBe(503);
  expect(await without.json()).toEqual({ ready: false, missing: ["accounts"], reports: "website" });
  const complete = await request.get(`${APP}/api/ready`);
  expect(await complete.json()).toEqual({ ready: true, missing: [], reports: "website" });
  expect(complete.status()).toBe(200);
});
