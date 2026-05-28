-- ============================================================================
-- Run this in Supabase SQL Editor AFTER:
--   1. schema.sql has been executed
--   2. All 3 admins have signed in once (so their auth.users rows exist)
-- ============================================================================

-- Edit the email addresses below if Bhagyashree / Rohan use different ones.
update profiles set role = 'admin', full_name = 'Rahul Dang',  is_active = true
  where email = 'carahuldang@gmail.com';

update profiles set role = 'admin', full_name = 'Bhagyashree', is_active = true
  where email = 'bhagyashree@rdarealty.com';

update profiles set role = 'admin', full_name = 'Rohan',       is_active = true
  where email = 'rohan@rdarealty.com';

-- Verify
select email, full_name, role, is_active from profiles where role = 'admin';
