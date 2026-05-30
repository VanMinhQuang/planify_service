CREATE TABLE "plan_likes" (
  "id" TEXT NOT NULL,
  "plan_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "plan_likes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "plan_likes_plan_id_user_id_key" ON "plan_likes"("plan_id", "user_id");
CREATE INDEX "plan_likes_user_id_created_at_idx" ON "plan_likes"("user_id", "created_at");

ALTER TABLE "plan_likes"
  ADD CONSTRAINT "plan_likes_plan_id_fkey"
  FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "plan_likes"
  ADD CONSTRAINT "plan_likes_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Demo data for local testing. Safe to rerun through Prisma because IDs are fixed.
INSERT INTO "users" (
  "id", "name", "email", "phone", "avatar_url", "created_at", "updated_at"
) VALUES
  (
    'demo-user-alice',
    'Alice Planner',
    'alice@planify.test',
    '+840000000001',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=256',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'demo-user-bob',
    'Bob Traveler',
    'bob@planify.test',
    '+840000000002',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=256',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'demo-user-cara',
    'Cara Organizer',
    'cara@planify.test',
    '+840000000003',
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=256',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  )
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "plans" (
  "id", "title", "description", "category", "cover_image_url",
  "start_date", "end_date", "owner_id", "is_archived", "visibility",
  "is_shared_to_feed", "created_at", "updated_at"
) VALUES
  (
    'demo-plan-dalat',
    'Da Lat Weekend',
    'Coffee, pine hills, night market, and easy checklist for the trip.',
    'TRAVEL',
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200',
    CURRENT_TIMESTAMP + INTERVAL '14 days',
    CURRENT_TIMESTAMP + INTERVAL '17 days',
    'demo-user-alice',
    false,
    'PUBLIC',
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'demo-plan-birthday',
    'Birthday Picnic',
    'Small picnic plan with shared food tasks and notes.',
    'EVENT',
    'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=1200',
    CURRENT_TIMESTAMP + INTERVAL '7 days',
    CURRENT_TIMESTAMP + INTERVAL '7 days',
    'demo-user-bob',
    false,
    'FRIENDS',
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'demo-plan-weekly',
    'Weekly Reset',
    'Private personal planning board.',
    'PERSONAL',
    null,
    CURRENT_TIMESTAMP + INTERVAL '2 days',
    CURRENT_TIMESTAMP + INTERVAL '2 days',
    'demo-user-cara',
    false,
    'PRIVATE',
    false,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  )
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "plan_members" (
  "id", "plan_id", "user_id", "role", "joined_at"
) VALUES
  ('demo-member-alice-dalat', 'demo-plan-dalat', 'demo-user-alice', 'OWNER', CURRENT_TIMESTAMP),
  ('demo-member-bob-dalat', 'demo-plan-dalat', 'demo-user-bob', 'EDITOR', CURRENT_TIMESTAMP),
  ('demo-member-bob-birthday', 'demo-plan-birthday', 'demo-user-bob', 'OWNER', CURRENT_TIMESTAMP),
  ('demo-member-alice-birthday', 'demo-plan-birthday', 'demo-user-alice', 'VIEWER', CURRENT_TIMESTAMP),
  ('demo-member-cara-weekly', 'demo-plan-weekly', 'demo-user-cara', 'OWNER', CURRENT_TIMESTAMP)
ON CONFLICT ("plan_id", "user_id") DO NOTHING;

INSERT INTO "friendships" (
  "id", "requester_id", "addressee_id", "status", "created_at", "updated_at"
) VALUES
  ('demo-friend-alice-bob', 'demo-user-alice', 'demo-user-bob', 'ACCEPTED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('demo-friend-bob-cara', 'demo-user-bob', 'demo-user-cara', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("requester_id", "addressee_id") DO NOTHING;

INSERT INTO "tasks" (
  "id", "plan_id", "title", "is_done", "assigned_to", "due_date",
  "created_by", "created_at", "updated_at"
) VALUES
  (
    'demo-task-book-hotel',
    'demo-plan-dalat',
    'Book hotel near night market',
    true,
    'demo-user-alice',
    CURRENT_TIMESTAMP + INTERVAL '10 days',
    'demo-user-alice',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'demo-task-pack-jacket',
    'demo-plan-dalat',
    'Pack light jacket',
    false,
    'demo-user-bob',
    CURRENT_TIMESTAMP + INTERVAL '13 days',
    'demo-user-bob',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'demo-task-bring-snacks',
    'demo-plan-birthday',
    'Bring snacks and drinks',
    false,
    'demo-user-alice',
    CURRENT_TIMESTAMP + INTERVAL '6 days',
    'demo-user-bob',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  )
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "notes" (
  "id", "plan_id", "content", "created_by", "created_at", "updated_at"
) VALUES
  (
    'demo-note-dalat-weather',
    'demo-plan-dalat',
    'Check weather again 2 days before leaving.',
    'demo-user-alice',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'demo-note-birthday-location',
    'demo-plan-birthday',
    'Meet near the lake entrance at 4 PM.',
    'demo-user-bob',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  )
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "plan_comments" (
  "id", "plan_id", "user_id", "content", "created_at", "updated_at"
) VALUES
  (
    'demo-comment-dalat-bob',
    'demo-plan-dalat',
    'demo-user-bob',
    'This looks perfect. I can handle transport.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'demo-comment-birthday-alice',
    'demo-plan-birthday',
    'demo-user-alice',
    'I will bring fruit and paper cups.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  )
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "plan_likes" (
  "id", "plan_id", "user_id", "created_at"
) VALUES
  ('demo-like-dalat-bob', 'demo-plan-dalat', 'demo-user-bob', CURRENT_TIMESTAMP),
  ('demo-like-dalat-cara', 'demo-plan-dalat', 'demo-user-cara', CURRENT_TIMESTAMP),
  ('demo-like-birthday-alice', 'demo-plan-birthday', 'demo-user-alice', CURRENT_TIMESTAMP)
ON CONFLICT ("plan_id", "user_id") DO NOTHING;
