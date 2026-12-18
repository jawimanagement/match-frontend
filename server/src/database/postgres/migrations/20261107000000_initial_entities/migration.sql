-- Canonical scoring-entities 1.0.6 schema. PostgreSQL only.
BEGIN;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "CategoryCode" AS ENUM ('tanding', 'ganda', 'regu', 'jurus_baku', 'solo_kreatif', 'tunggal');

-- CreateEnum
CREATE TYPE "ScoreType" AS ENUM ('punch', 'kick', 'drop', 'bina', 'hukum', 'tegur', 'kemantapan', 'kebenaran');

-- CreateEnum
CREATE TYPE "ScoreStatus" AS ENUM ('pending', 'valid', 'invalid');

-- CreateEnum
CREATE TYPE "LogOperation" AS ENUM ('create', 'update', 'delete');

-- CreateEnum
CREATE TYPE "LogStatus" AS ENUM ('success', 'failed');

-- CreateEnum
CREATE TYPE "AthleteStatus" AS ENUM ('disqualified', 'surrendered', 'valid', 'pending');

-- CreateEnum
CREATE TYPE "WinnerStatus" AS ENUM ('winner', 'loser', 'draw', 'pending');

-- CreateEnum
CREATE TYPE "MatchScheduleSession" AS ENUM ('morning', 'afternoon', 'evening');

-- CreateEnum
CREATE TYPE "MatchScheduleStatus" AS ENUM ('pending', 'running', 'finished');

-- CreateEnum
CREATE TYPE "WeightStatus" AS ENUM ('overweight', 'underweight', 'surrendered', 'valid', 'pending');

-- CreateTable
CREATE TABLE "athletes" (
    "id" CHAR(26) NOT NULL,
    "national_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gender" INTEGER NOT NULL,
    "dob" TEXT,
    "avatar" TEXT,

    CONSTRAINT "athletes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" CHAR(26) NOT NULL,
    "external_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "arena" INTEGER,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "final_score" (
    "id" CHAR(26) NOT NULL,
    "score_type" "ScoreType" NOT NULL,
    "score" TEXT NOT NULL,
    "match_schedule_id" CHAR(26) NOT NULL,
    "participant_team_id" CHAR(26) NOT NULL,
    "round" INTEGER NOT NULL DEFAULT 1,
    "increment" INTEGER NOT NULL DEFAULT 1,
    "created_at" DOUBLE PRECISION NOT NULL,
    "created_by" CHAR(26) NOT NULL,

    CONSTRAINT "final_score_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "age_group" (
    "id" CHAR(26) NOT NULL,
    "external_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "min_age" DOUBLE PRECISION,
    "max_age" DOUBLE PRECISION,

    CONSTRAINT "age_group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "match_schedule" (
    "id" CHAR(26) NOT NULL,
    "events_id" CHAR(26) NOT NULL,
    "weight_id" CHAR(26) NOT NULL,
    "arena" INTEGER NOT NULL DEFAULT 1,
    "pool" INTEGER NOT NULL DEFAULT 1,
    "round" INTEGER NOT NULL DEFAULT 1,
    "qualification" TEXT NOT NULL,
    "red_corner" CHAR(26),
    "blue_corner" CHAR(26),
    "date" TEXT NOT NULL,
    "session" "MatchScheduleSession" NOT NULL,
    "winner" CHAR(26),
    "next_match_schedule_id" CHAR(26),
    "status" "MatchScheduleStatus" NOT NULL DEFAULT 'pending',
    "properties" JSONB NOT NULL DEFAULT '{"red":{"status":"pending","score":{"total":0,"properties":{}},"winner_status":{"status":"pending","remarks":null}},"blue":{"status":"pending","score":{"total":0,"properties":{}},"winner_status":{"status":"pending","remarks":null}}}',
    "created_at" DOUBLE PRECISION NOT NULL,
    "updated_at" DOUBLE PRECISION NOT NULL,
    "created_by" CHAR(26) NOT NULL,
    "updated_by" CHAR(26) NOT NULL,

    CONSTRAINT "match_schedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "match_schedule_calls" (
    "id" CHAR(26) NOT NULL,
    "match_schedule_id" CHAR(26) NOT NULL,
    "participant_team_id" CHAR(26) NOT NULL,
    "call_count" INTEGER NOT NULL DEFAULT 1,
    "created_at" TEXT NOT NULL,
    "created_by" CHAR(26) NOT NULL,

    CONSTRAINT "match_schedule_calls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "category" (
    "id" CHAR(26) NOT NULL,
    "external_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "min_athlete" INTEGER NOT NULL,
    "max_athlete" INTEGER NOT NULL,
    "code" "CategoryCode" NOT NULL,

    CONSTRAINT "category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weight_class" (
    "id" CHAR(26) NOT NULL,
    "external_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "weight_class_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contingent" (
    "id" CHAR(26) NOT NULL,
    "external_id" TEXT NOT NULL,
    "events_id" CHAR(26) NOT NULL,
    "name" TEXT NOT NULL,
    "flag" TEXT,

    CONSTRAINT "contingent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logs" (
    "id" CHAR(26) NOT NULL,
    "operation" "LogOperation" NOT NULL,
    "status" "LogStatus" NOT NULL,
    "message" TEXT,
    "data" JSONB NOT NULL,
    "reference_table" TEXT NOT NULL,
    "reference_column" TEXT NOT NULL,
    "reference_value" TEXT NOT NULL,
    "created_at" DOUBLE PRECISION NOT NULL,
    "increment" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participant" (
    "id" CHAR(26) NOT NULL,
    "external_id" TEXT NOT NULL,
    "athletes_id" CHAR(26) NOT NULL,
    "valid" BOOLEAN NOT NULL DEFAULT false,
    "participant_team_id" CHAR(26) NOT NULL,

    CONSTRAINT "participant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participant_team" (
    "id" CHAR(26) NOT NULL,
    "weight_id" CHAR(26) NOT NULL,
    "contingent_id" CHAR(26) NOT NULL,
    "events_id" CHAR(26) NOT NULL,

    CONSTRAINT "participant_team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" CHAR(26) NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "level" INTEGER NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scores" (
    "id" CHAR(26) NOT NULL,
    "score_type" "ScoreType" NOT NULL,
    "score" TEXT NOT NULL,
    "match_schedule_id" CHAR(26) NOT NULL,
    "participant_team_id" CHAR(26) NOT NULL,
    "round" INTEGER NOT NULL DEFAULT 1,
    "increment" INTEGER NOT NULL DEFAULT 1,
    "status" "ScoreStatus" NOT NULL DEFAULT 'pending',
    "created_at" DOUBLE PRECISION NOT NULL,
    "created_by" CHAR(26) NOT NULL,

    CONSTRAINT "scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "draw" (
    "id" CHAR(26) NOT NULL,
    "pool" INTEGER NOT NULL DEFAULT 1,
    "increment" INTEGER NOT NULL DEFAULT 1,
    "participant_team_id" CHAR(26) NOT NULL,
    "participant_team_info" JSONB NOT NULL,
    "created_at" DOUBLE PRECISION NOT NULL,
    "created_by" CHAR(26) NOT NULL,
    "updated_at" DOUBLE PRECISION,
    "updated_by" CHAR(26),

    CONSTRAINT "draw_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_login" (
    "id" CHAR(26) NOT NULL,
    "users_id" CHAR(26) NOT NULL,
    "token" TEXT NOT NULL,
    "refresh_token" TEXT NOT NULL,
    "expired_at" DOUBLE PRECISION NOT NULL,
    "created_at" DOUBLE PRECISION NOT NULL,
    "arena" INTEGER NOT NULL,

    CONSTRAINT "user_login_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" CHAR(26) NOT NULL,
    "name" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "roles_id" CHAR(26) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weight" (
    "id" CHAR(26) NOT NULL,
    "external_id" TEXT NOT NULL,
    "category_id" CHAR(26) NOT NULL,
    "age_group_id" CHAR(26) NOT NULL,
    "weight_class_id" CHAR(26),
    "min_weight" DOUBLE PRECISION,
    "max_weight" DOUBLE PRECISION,

    CONSTRAINT "weight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weight_verification" (
    "id" CHAR(26) NOT NULL,
    "participant_team_id" CHAR(26) NOT NULL,
    "weight_id" CHAR(26) NOT NULL,
    "verified_by" CHAR(26),
    "verified_at" TIMESTAMP(3),
    "status" "WeightStatus" NOT NULL DEFAULT 'pending',

    CONSTRAINT "weight_verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weight_verification_calls" (
    "id" CHAR(26) NOT NULL,
    "weight_verification_id" CHAR(26) NOT NULL,
    "call_count" INTEGER NOT NULL DEFAULT 1,
    "created_at" TEXT NOT NULL,
    "created_by" CHAR(26) NOT NULL,

    CONSTRAINT "weight_verification_calls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "winner" (
    "id" CHAR(26) NOT NULL,
    "events_id" CHAR(26) NOT NULL,
    "participant_team_id" CHAR(26) NOT NULL,
    "contingent_id" CHAR(26) NOT NULL,
    "match_schedule_id" CHAR(26) NOT NULL,
    "weight_id" CHAR(26) NOT NULL,
    "rank" DOUBLE PRECISION NOT NULL,
    "winner_status" "WinnerStatus" NOT NULL DEFAULT 'pending',

    CONSTRAINT "winner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "participant_participant_team_id_idx" ON "participant"("participant_team_id");

-- AddForeignKey
ALTER TABLE "final_score" ADD CONSTRAINT "final_score_match_schedule_id_fkey" FOREIGN KEY ("match_schedule_id") REFERENCES "match_schedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "final_score" ADD CONSTRAINT "final_score_participant_team_id_fkey" FOREIGN KEY ("participant_team_id") REFERENCES "participant_team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "final_score" ADD CONSTRAINT "final_score_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule" ADD CONSTRAINT "match_schedule_events_id_fkey" FOREIGN KEY ("events_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule" ADD CONSTRAINT "match_schedule_weight_id_fkey" FOREIGN KEY ("weight_id") REFERENCES "weight"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule" ADD CONSTRAINT "match_schedule_red_corner_fkey" FOREIGN KEY ("red_corner") REFERENCES "participant_team"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule" ADD CONSTRAINT "match_schedule_blue_corner_fkey" FOREIGN KEY ("blue_corner") REFERENCES "participant_team"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule" ADD CONSTRAINT "match_schedule_winner_fkey" FOREIGN KEY ("winner") REFERENCES "participant_team"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule" ADD CONSTRAINT "match_schedule_next_match_schedule_id_fkey" FOREIGN KEY ("next_match_schedule_id") REFERENCES "match_schedule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule" ADD CONSTRAINT "match_schedule_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule" ADD CONSTRAINT "match_schedule_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule_calls" ADD CONSTRAINT "match_schedule_calls_match_schedule_id_fkey" FOREIGN KEY ("match_schedule_id") REFERENCES "match_schedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule_calls" ADD CONSTRAINT "match_schedule_calls_participant_team_id_fkey" FOREIGN KEY ("participant_team_id") REFERENCES "participant_team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_schedule_calls" ADD CONSTRAINT "match_schedule_calls_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contingent" ADD CONSTRAINT "contingent_events_id_fkey" FOREIGN KEY ("events_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant" ADD CONSTRAINT "participant_athletes_id_fkey" FOREIGN KEY ("athletes_id") REFERENCES "athletes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant" ADD CONSTRAINT "participant_participant_team_id_fkey" FOREIGN KEY ("participant_team_id") REFERENCES "participant_team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_team" ADD CONSTRAINT "participant_team_weight_id_fkey" FOREIGN KEY ("weight_id") REFERENCES "weight"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_team" ADD CONSTRAINT "participant_team_contingent_id_fkey" FOREIGN KEY ("contingent_id") REFERENCES "contingent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_team" ADD CONSTRAINT "participant_team_events_id_fkey" FOREIGN KEY ("events_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scores" ADD CONSTRAINT "scores_match_schedule_id_fkey" FOREIGN KEY ("match_schedule_id") REFERENCES "match_schedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scores" ADD CONSTRAINT "scores_participant_team_id_fkey" FOREIGN KEY ("participant_team_id") REFERENCES "participant_team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scores" ADD CONSTRAINT "scores_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draw" ADD CONSTRAINT "draw_participant_team_id_fkey" FOREIGN KEY ("participant_team_id") REFERENCES "participant_team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draw" ADD CONSTRAINT "draw_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "draw" ADD CONSTRAINT "draw_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_login" ADD CONSTRAINT "user_login_users_id_fkey" FOREIGN KEY ("users_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_roles_id_fkey" FOREIGN KEY ("roles_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weight" ADD CONSTRAINT "weight_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weight" ADD CONSTRAINT "weight_age_group_id_fkey" FOREIGN KEY ("age_group_id") REFERENCES "age_group"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weight" ADD CONSTRAINT "weight_weight_class_id_fkey" FOREIGN KEY ("weight_class_id") REFERENCES "weight_class"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weight_verification" ADD CONSTRAINT "weight_verification_participant_team_id_fkey" FOREIGN KEY ("participant_team_id") REFERENCES "participant_team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weight_verification" ADD CONSTRAINT "weight_verification_weight_id_fkey" FOREIGN KEY ("weight_id") REFERENCES "weight"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weight_verification" ADD CONSTRAINT "weight_verification_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weight_verification_calls" ADD CONSTRAINT "weight_verification_calls_weight_verification_id_fkey" FOREIGN KEY ("weight_verification_id") REFERENCES "weight_verification"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weight_verification_calls" ADD CONSTRAINT "weight_verification_calls_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "winner" ADD CONSTRAINT "winner_events_id_fkey" FOREIGN KEY ("events_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "winner" ADD CONSTRAINT "winner_participant_team_id_fkey" FOREIGN KEY ("participant_team_id") REFERENCES "participant_team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "winner" ADD CONSTRAINT "winner_contingent_id_fkey" FOREIGN KEY ("contingent_id") REFERENCES "contingent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "winner" ADD CONSTRAINT "winner_match_schedule_id_fkey" FOREIGN KEY ("match_schedule_id") REFERENCES "match_schedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "winner" ADD CONSTRAINT "winner_weight_id_fkey" FOREIGN KEY ("weight_id") REFERENCES "weight"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


COMMIT;
