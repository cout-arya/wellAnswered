-- What each person used on one day.
CREATE TABLE "usage" (
    "userId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "speechMs" INTEGER NOT NULL DEFAULT 0,
    "requests" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "usage_pkey" PRIMARY KEY ("userId", "day")
);

-- What everyone together used of one outside service on one day.
CREATE TABLE "service_use" (
    "service" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "service_use_pkey" PRIMARY KEY ("service", "day")
);

-- The daily limits for one person. There is only one row.
CREATE TABLE "limits" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "minutes" INTEGER NOT NULL,
    "requests" INTEGER NOT NULL,

    CONSTRAINT "limits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "usage_day_idx" ON "usage"("day");

ALTER TABLE "usage" ADD CONSTRAINT "usage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
