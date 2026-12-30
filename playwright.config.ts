import path from "node:path";
import { defineConfig } from "@playwright/test";

/** Uses the installed Google Chrome with a recorded voice as the microphone. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  // GitHub's machines are smaller.
  workers: process.env.CI ? 3 : 5,
  forbidOnly: Boolean(process.env.CI),
  // On GitHub, the reason for a failure is shown beside the test.
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: "http://localhost:3100",
    channel: "chrome",
    // Shows each step of a test that failed.
    trace: "retain-on-failure",
    permissions: ["microphone", "camera"],
    launchOptions: {
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
        `--use-file-for-fake-audio-capture=${path.resolve("e2e/ship.wav")}`,
      ],
    },
  },
  webServer: {
    command: `"${process.execPath}" e2e/serve.mjs`,
    url: "http://localhost:3101",
    timeout: 180_000,
  },
});
