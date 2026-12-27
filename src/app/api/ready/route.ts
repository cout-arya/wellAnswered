import { connection } from "next/server";
import { accountsReady } from "@/lib/accounts/settings";
import { serviceConnected, serviceReady } from "@/lib/ai/service";
import { missingServices } from "@/lib/connected";
import { db } from "@/lib/db";

/** Asked again only after this long, so that nobody can keep the database busy with it. */
const FRESH_MS = 10_000;
let last: { at: number; missing: Promise<string[]> } | undefined;

/** Names the parts that do not work. Never says why, because anyone can ask. */
async function look(): Promise<string[]> {
  const missing = missingServices();
  if (serviceConnected() && !(await serviceReady())) missing.push("reports");
  if (!accountsReady()) return [...missing, "accounts"];
  try {
    // A table from the newest update, so an update that was missed shows too.
    await db().limits.findFirst();
  } catch (error) {
    console.error("The database is not ready:", String(error));
    missing.push("database");
  }
  return missing;
}

/**
 * Whether a new version can really work, and which part makes the reports.
 * Every version must pass this before people see it.
 */
export async function GET() {
  await connection();
  if (!last || Date.now() - last.at > FRESH_MS) last = { at: Date.now(), missing: look() };
  const missing = await last.missing;
  return Response.json(
    { ready: !missing.length, missing, reports: serviceConnected() ? "python" : "website" },
    { status: missing.length ? 503 : 200, headers: { "cache-control": "no-store" } },
  );
}
