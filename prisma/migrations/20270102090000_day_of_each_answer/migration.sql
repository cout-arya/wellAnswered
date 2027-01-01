-- The learner's own calendar day when they said this. A talk can go on past midnight.
-- Empty for what was said before this column: the day of the talk counts then.
ALTER TABLE "turn" ADD COLUMN "day" TEXT;
