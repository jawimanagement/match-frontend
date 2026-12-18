BEGIN;

UPDATE "draw" SET "draw_type" = 'match' WHERE "draw_type" IS NULL;
UPDATE "match_schedule" SET "schedule_type" = 'match' WHERE "schedule_type" IS NULL;

ALTER TABLE "draw" ALTER COLUMN "draw_type" SET DEFAULT 'match',
  ALTER COLUMN "draw_type" SET NOT NULL;
ALTER TABLE "match_schedule" ALTER COLUMN "schedule_type" SET DEFAULT 'match',
  ALTER COLUMN "schedule_type" SET NOT NULL;

CREATE UNIQUE INDEX "match_schedule_bracket_key"
  ON "match_schedule" ("events_id", "weight_id", "pool", "bracket_number");
CREATE UNIQUE INDEX "match_schedule_assignment_key"
  ON "match_schedule" ("events_id", "date", "arena", "schedule_number");

COMMIT;
