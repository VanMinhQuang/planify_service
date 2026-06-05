-- Social MVP: plan visibility, feed sharing, friendships, comments, and richer member roles.

CREATE TYPE "PlanVisibility" AS ENUM ('PRIVATE', 'FRIENDS', 'PUBLIC');
CREATE TYPE "FriendshipStatus" AS ENUM ('PENDING', 'ACCEPTED', 'BLOCKED');

ALTER TYPE "PlanMemberRole" RENAME TO "PlanMemberRole_old";
CREATE TYPE "PlanMemberRole" AS ENUM ('OWNER', 'EDITOR', 'VIEWER');

ALTER TABLE "plan_members"
  ALTER COLUMN "role" DROP DEFAULT;

ALTER TABLE "plan_members"
  ALTER COLUMN "role" TYPE "PlanMemberRole"
  USING (
    CASE
      WHEN "role"::text = 'OWNER' THEN 'OWNER'
      ELSE 'EDITOR'
    END
  )::"PlanMemberRole";

ALTER TABLE "plan_members"
  ALTER COLUMN "role" SET DEFAULT 'EDITOR';

DROP TYPE "PlanMemberRole_old";

ALTER TABLE "plans"
  ADD COLUMN "visibility" "PlanVisibility" NOT NULL DEFAULT 'PRIVATE',
  ADD COLUMN "is_shared_to_feed" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "friendships" (
  "id" TEXT NOT NULL,
  "requester_id" TEXT NOT NULL,
  "addressee_id" TEXT NOT NULL,
  "status" "FriendshipStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "friendships_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "plan_comments" (
  "id" TEXT NOT NULL,
  "plan_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "plan_comments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "friendships_requester_id_addressee_id_key" ON "friendships"("requester_id", "addressee_id");
CREATE INDEX "friendships_addressee_id_status_idx" ON "friendships"("addressee_id", "status");
CREATE INDEX "friendships_requester_id_status_idx" ON "friendships"("requester_id", "status");
CREATE INDEX "plan_comments_plan_id_created_at_idx" ON "plan_comments"("plan_id", "created_at");
CREATE INDEX "plans_visibility_is_shared_to_feed_start_date_idx" ON "plans"("visibility", "is_shared_to_feed", "start_date");

ALTER TABLE "friendships"
  ADD CONSTRAINT "friendships_requester_id_fkey"
  FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "friendships"
  ADD CONSTRAINT "friendships_addressee_id_fkey"
  FOREIGN KEY ("addressee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "plan_comments"
  ADD CONSTRAINT "plan_comments_plan_id_fkey"
  FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "plan_comments"
  ADD CONSTRAINT "plan_comments_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
