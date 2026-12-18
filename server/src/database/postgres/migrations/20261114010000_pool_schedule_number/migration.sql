BEGIN;
CREATE UNIQUE INDEX "match_schedule_pool_number_key"
ON "match_schedule" ("events_id", "weight_id", "pool", "schedule_type", "schedule_number");
DROP INDEX "match_schedule_assignment_key";
COMMIT;
