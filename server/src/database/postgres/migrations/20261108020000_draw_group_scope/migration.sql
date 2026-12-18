BEGIN;

ALTER TABLE "weight" ADD COLUMN "gender" INTEGER;

ALTER TABLE "draw"
  ADD COLUMN "events_id" CHAR(26),
  ADD COLUMN "weight_id" CHAR(26);

UPDATE "draw" AS placement
SET "events_id" = team."events_id", "weight_id" = team."weight_id"
FROM "participant_team" AS team
WHERE team."id" = placement."participant_team_id";

ALTER TABLE "draw"
  ALTER COLUMN "events_id" SET NOT NULL,
  ADD CONSTRAINT "draw_events_id_fkey"
    FOREIGN KEY ("events_id") REFERENCES "events" ("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "draw_weight_id_fkey"
    FOREIGN KEY ("weight_id") REFERENCES "weight" ("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  DROP COLUMN "increment",
  DROP COLUMN "participant_team_info";

CREATE INDEX "draw_group_idx" ON "draw" ("weight_id", "events_id", "pool", "draw_type");

COMMIT;
