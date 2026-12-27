import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

// Kept on globalThis so a code change during development reuses the connection.
const kept = globalThis as unknown as { db?: PrismaClient };

/** Connections to keep open. Add `connection_limit` to the address to change it. */
function connectionLimit(address: string): number {
  return Number(URL.parse(address)?.searchParams.get("connection_limit")) || 5;
}

/**
 * Neon's address says "require", which this driver already treats as the
 * strictest check. Saying so plainly stops a long warning at every start.
 */
const strict = (address: string) => address.replace(/([?&]sslmode=)(?:require|prefer|verify-ca)\b/, "$1verify-full");

/**
 * How long an unused connection stays open. From a laptop, connecting to a
 * distant database can take over a second, so it lasts between the answers in a
 * talk. Online the database is next door, and an open connection keeps a paid
 * server awake.
 */
const IDLE_MS = process.env.VERCEL ? 5_000 : 4 * 60_000;

function connect(): PrismaClient {
  const connectionString = strict(process.env.DATABASE_URL ?? "");
  const pool = new Pool({
    connectionString,
    max: connectionLimit(connectionString),
    idleTimeoutMillis: IDLE_MS,
    // Notices connections that died.
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
  });
  // Lets Vercel close unused connections before it pauses the server.
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool, { disposeExternalPool: true }) });
}

export const db = (): PrismaClient => (kept.db ??= connect());
