ALTER TABLE "users" ADD COLUMN "firebase_uid" TEXT;
ALTER TABLE "users" ADD COLUMN "phone" TEXT;
ALTER TABLE "users" ADD COLUMN "password_hash" TEXT;

ALTER TABLE "users" ALTER COLUMN "google_sub" DROP NOT NULL;
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;

CREATE UNIQUE INDEX "users_firebase_uid_key" ON "users"("firebase_uid");
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");
