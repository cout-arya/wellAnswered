import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // This package throws outside Next.js, so tests use its empty version.
      "server-only": path.resolve(import.meta.dirname, "node_modules/server-only/empty.js"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    // Many tests start a small Postgres first, which is slow on a busy machine.
    hookTimeout: 60_000,
    testTimeout: 20_000,
  },
});
