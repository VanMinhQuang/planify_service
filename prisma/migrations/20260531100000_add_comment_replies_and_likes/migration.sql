ALTER TABLE "plan_comments"
  ADD COLUMN "parent_id" TEXT;

CREATE TABLE "plan_comment_likes" (
  "id" TEXT NOT NULL,
  "comment_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "plan_comment_likes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "plan_comments_plan_id_parent_id_created_at_idx"
  ON "plan_comments"("plan_id", "parent_id", "created_at");

CREATE UNIQUE INDEX "plan_comment_likes_comment_id_user_id_key"
  ON "plan_comment_likes"("comment_id", "user_id");

CREATE INDEX "plan_comment_likes_user_id_created_at_idx"
  ON "plan_comment_likes"("user_id", "created_at");

ALTER TABLE "plan_comments"
  ADD CONSTRAINT "plan_comments_parent_id_fkey"
  FOREIGN KEY ("parent_id") REFERENCES "plan_comments"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "plan_comment_likes"
  ADD CONSTRAINT "plan_comment_likes_comment_id_fkey"
  FOREIGN KEY ("comment_id") REFERENCES "plan_comments"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "plan_comment_likes"
  ADD CONSTRAINT "plan_comment_likes_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
