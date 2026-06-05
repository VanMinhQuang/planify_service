CREATE TYPE "NoteType" AS ENUM (
  'GENERAL',
  'ITINERARY',
  'BOOKING',
  'PACKING',
  'REMINDER',
  'IDEA',
  'WARNING'
);

ALTER TABLE "notes"
ADD COLUMN "topic" TEXT,
ADD COLUMN "type" "NoteType" NOT NULL DEFAULT 'GENERAL',
ADD COLUMN "assigned_to" TEXT,
ADD COLUMN "task_id" TEXT;

ALTER TABLE "notes"
ADD CONSTRAINT "notes_assigned_to_fkey"
FOREIGN KEY ("assigned_to") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "notes"
ADD CONSTRAINT "notes_task_id_fkey"
FOREIGN KEY ("task_id") REFERENCES "tasks"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "notes_plan_id_type_created_at_id_idx"
ON "notes"("plan_id", "type", "created_at", "id");

CREATE INDEX "notes_plan_id_assigned_to_created_at_id_idx"
ON "notes"("plan_id", "assigned_to", "created_at", "id");

CREATE INDEX "notes_plan_id_task_id_created_at_id_idx"
ON "notes"("plan_id", "task_id", "created_at", "id");

CREATE INDEX "notes_plan_id_created_by_created_at_id_idx"
ON "notes"("plan_id", "created_by", "created_at", "id");
