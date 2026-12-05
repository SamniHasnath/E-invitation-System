-- Request-based workflow: customers submit requests, admins design and deliver.
-- Existing data is kept: DRAFT → SUBMITTED, PUBLISHED → READY.

-- AlterEnum (rename keeps existing rows)
ALTER TYPE "EventStatus" RENAME VALUE 'DRAFT' TO 'SUBMITTED';
ALTER TYPE "EventStatus" RENAME VALUE 'PUBLISHED' TO 'READY';
ALTER TYPE "EventStatus" ADD VALUE IF NOT EXISTS 'IN_PROGRESS' BEFORE 'READY';
ALTER TYPE "EventStatus" ADD VALUE IF NOT EXISTS 'CHANGES_REQUESTED' AFTER 'READY';

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('SUBMITTED', 'UPDATED', 'STATUS_CHANGED', 'MESSAGE');

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "customer_notes" VARCHAR(1000),
ADD COLUMN     "delivered_at" TIMESTAMP(3),
ALTER COLUMN "status" SET DEFAULT 'SUBMITTED';

-- Already-published events count as delivered
UPDATE "events" SET "delivered_at" = "updated_at" WHERE "status" = 'READY';

-- CreateTable
CREATE TABLE "event_activities" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "actor_role" "Role" NOT NULL,
    "actor_name" VARCHAR(100) NOT NULL,
    "type" "ActivityType" NOT NULL,
    "status" "EventStatus",
    "message" VARCHAR(1000),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_activities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "event_activities_event_id_created_at_idx" ON "event_activities"("event_id", "created_at");

-- AddForeignKey
ALTER TABLE "event_activities" ADD CONSTRAINT "event_activities_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
