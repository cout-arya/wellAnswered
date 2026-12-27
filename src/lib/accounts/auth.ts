import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import { appUrl } from "./settings";

const DAY = 60 * 60 * 24;

function createAuth() {
  return betterAuth({
    baseURL: appUrl(),
    secret: process.env.BETTER_AUTH_SECRET,
    database: prismaAdapter(db(), { provider: "postgresql", transaction: true }),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        prompt: "select_account",
      },
    },
    session: { expiresIn: 30 * DAY, updateAge: DAY },
    user: {
      // Anyone with a Google account may sign in. Runs on every sign-in.
      validateUserInfo: ({ user }) => {
        if (user.email && user.emailVerified) return;
        return { error: "not_verified", errorDescription: "Google has not verified this email." };
      },
    },
    account: { updateAccountOnSignIn: false },
    databaseHooks: {
      account: {
        create: {
          // Google is used only to prove who is signing in, so its access
          // tokens are never stored.
          before: async (account) => ({
            data: { ...account, accessToken: null, refreshToken: null, idToken: null },
          }),
        },
      },
    },
    telemetry: { enabled: false },
    // Must stay last: it lets server actions set the sign-in cookie.
    plugins: [nextCookies()],
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

/** Call only when `accountsReady()` is true. */
export const getAuth = () => (auth ??= createAuth());
