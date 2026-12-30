import type { NextConfig } from "next";

const developing = process.env.NODE_ENV === "development";

/**
 * What a page may load. Everything comes from the app itself, so text that
 * someone manages to inject cannot fetch a script or send anything away.
 * Inline scripts stay allowed, because pages are prepared before anyone asks
 * for them and so cannot carry a fresh one-time code.
 */
const contentPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${developing ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  // Recordings are played back from the browser's memory.
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  // Signing in leaves for Google.
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "microphone=(self), camera=(self), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Packs the app with only the files it needs. The Docker image asks for this.
  output: process.env.STANDALONE ? "standalone" : undefined,
  poweredByHeader: false,
  headers: () => [
    { source: "/:path*", headers: securityHeaders },
    // The faces are many small pictures. Without this, each one is checked again in every call.
    { source: "/interviewers/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
  ],
  // The quests moved to the Today page. Old links and bookmarks still work.
  redirects: () => [{ source: "/quests", destination: "/today", permanent: false }],
  // Forms carry resumes and other private text, which must not be printed.
  logging: { serverFunctions: false },
  // Loaded by Node as it is, because it opens its own network sockets.
  serverExternalPackages: ["microsoft-cognitiveservices-speech-sdk"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
