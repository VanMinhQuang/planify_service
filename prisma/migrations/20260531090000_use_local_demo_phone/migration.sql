-- Use requested local phone numbers for demo logins.

UPDATE "users"
SET
  "phone" = '0919123124',
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'demo-user-alice';


UPDATE "users"
SET
  "phone" = '0919123125',
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'demo-user-bob';


UPDATE "users"
SET
  "phone" = '0919123126',
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'demo-user-cara';
