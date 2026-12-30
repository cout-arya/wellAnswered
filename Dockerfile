# syntax=docker/dockerfile:1

# Installs every package and builds the app. This stage is large and is used
# only to build, and to prepare the database.
FROM node:26-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Prisma prepares the database with a tool that needs OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
# Copied first, so that packages are installed again only when they change.
COPY package.json package-lock.json prisma7.config.ts ./
COPY prisma ./prisma
RUN --mount=type=cache,target=/root/.npm npm ci
COPY next.config.ts tsconfig.json ./
COPY src ./src
# Both parts of the app ask the same models.
COPY ai-service/app/models.json ./ai-service/app/models.json
RUN STANDALONE=1 npm run build

# The app itself, with only the files it needs. Keys are given when it starts,
# and are never part of the image.
FROM node:26-slim AS app
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY public ./public
# Not root, and it cannot change its own files.
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/api/health`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
