CREATE TYPE "InviteStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

ALTER TABLE "invite_codes"
ADD COLUMN "invitee_id" TEXT,
ADD COLUMN "role" "PlanMemberRole" NOT NULL DEFAULT 'EDITOR',
ADD COLUMN "status" "InviteStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "responded_at" TIMESTAMP(3);

CREATE INDEX "invite_codes_invitee_id_status_created_at_idx" ON "invite_codes"("invitee_id", "status", "created_at");
CREATE INDEX "invite_codes_created_by_created_at_idx" ON "invite_codes"("created_by", "created_at");

ALTER TABLE "invite_codes"
ADD CONSTRAINT "invite_codes_created_by_fkey"
FOREIGN KEY ("created_by") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "invite_codes"
ADD CONSTRAINT "invite_codes_invitee_id_fkey"
FOREIGN KEY ("invitee_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
