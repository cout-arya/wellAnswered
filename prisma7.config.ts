import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// The Prisma command line does not read .env.local by itself.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

/**
 * The address used to update the tables. Neon's shared "-pooler" address cannot
 * do that, so this is the direct one. An unused Neon database sleeps, and Prisma
 * waits only 5 seconds unless it is told to give it time to wake up.
 */
function updateAddress(address = ""): string {
  const direct = address.replace("-pooler.", ".");
  if (!direct || /[?&]connect_timeout=/.test(direct)) return direct;
  return `${direct}${direct.includes("?") ? "&" : "?"}connect_timeout=60`;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: updateAddress(process.env.DATABASE_URL) },
});
