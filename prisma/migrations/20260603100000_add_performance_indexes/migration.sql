CREATE INDEX "plans_start_date_id_idx" ON "plans"("start_date", "id");
CREATE INDEX "plans_updated_at_id_idx" ON "plans"("updated_at", "id");
CREATE INDEX "plans_is_shared_to_feed_visibility_updated_at_id_idx" ON "plans"("is_shared_to_feed", "visibility", "updated_at", "id");

CREATE INDEX "tasks_plan_id_is_done_created_at_id_idx" ON "tasks"("plan_id", "is_done", "created_at", "id");
CREATE INDEX "notes_plan_id_created_at_id_idx" ON "notes"("plan_id", "created_at", "id");
CREATE INDEX "activities_plan_id_created_at_id_idx" ON "activities"("plan_id", "created_at", "id");
CREATE INDEX "invite_codes_invitee_id_created_at_id_idx" ON "invite_codes"("invitee_id", "created_at", "id");
CREATE INDEX "notifications_user_id_created_at_id_idx" ON "notifications"("user_id", "created_at", "id");
CREATE INDEX "friendships_status_updated_at_idx" ON "friendships"("status", "updated_at");

CREATE INDEX "plan_comments_plan_id_created_at_id_idx" ON "plan_comments"("plan_id", "created_at", "id");
CREATE INDEX "plan_comments_plan_id_parent_id_created_at_id_idx" ON "plan_comments"("plan_id", "parent_id", "created_at", "id");
