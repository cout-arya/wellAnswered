import "server-only";

const NEEDED = [
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "ALLOWED_EMAILS",
] as const;

/** Names of the account settings that are still empty. */
export const missingSettings = (): string[] =>
  NEEDED.filter((name) => !process.env[name]?.trim());

/**
 * Accounts switch on when every setting is filled in. Until then the app runs
 * on this computer only, and keeps progress in the browser.
 */
export const accountsReady = () => missingSettings().length === 0;

const emails = (list = "") =>
  list
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

/** Only these people can sign in. Removing an email also ends its access. */
export const isAllowed = (email: string) => emails(process.env.ALLOWED_EMAILS).includes(email.trim().toLowerCase());

/**
 * The owner can see the usage page and has no daily limit. Without
 * `OWNER_EMAILS` it is the first person who may sign in.
 */
export function isOwner(email: string): boolean {
  const owners = emails(process.env.OWNER_EMAILS);
  return (owners.length ? owners : emails(process.env.ALLOWED_EMAILS).slice(0, 1)).includes(email.trim().toLowerCase());
}

/** The address people open the app at. */
export function appUrl(): string {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  const online = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return online ? `https://${online}` : "http://localhost:3000";
}
