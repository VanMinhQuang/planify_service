-- Enable phone/password login for local demo users.
-- Demo password for all three users: password123

UPDATE "users"
SET
  "password_hash" = '$2b$10$K/4riDPuhLXLpUondYeaWOcF6GE3WhyEGXTDxjhBXHITLoPobEwTi',
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" IN (
  'demo-user-alice',
  'demo-user-bob',
  'demo-user-cara'
);
