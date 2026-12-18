BEGIN;

CREATE TYPE "DrawType" AS ENUM ('pool', 'match');
CREATE TYPE "MatchScheduleType" AS ENUM ('pool', 'match');
CREATE TYPE "MatchCorner" AS ENUM ('red', 'blue');

ALTER TABLE "match_schedule"
  ADD COLUMN "schedule_type" "MatchScheduleType",
  ADD COLUMN "bracket_number" INTEGER,
  ADD COLUMN "schedule_number" INTEGER,
  ADD COLUMN "next_corner" "MatchCorner",
  ALTER COLUMN "arena" DROP NOT NULL,
  ALTER COLUMN "date" DROP NOT NULL,
  ALTER COLUMN "session" DROP NOT NULL;

ALTER TABLE "draw"
  ADD COLUMN "draw_type" "DrawType",
  ADD COLUMN "match_schedule_id" CHAR(26),
  ADD COLUMN "draw_number" INTEGER,
  ADD COLUMN "corner" "MatchCorner",
  ADD CONSTRAINT "draw_match_schedule_id_fkey"
    FOREIGN KEY ("match_schedule_id") REFERENCES "match_schedule" ("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "draw_match_schedule_idx" ON "draw" ("match_schedule_id");

COMMIT;
