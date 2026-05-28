-- ============================================================================
-- RDA Realty Dashboard — Seed data for local testing
-- Run AFTER schema.sql, and AFTER the three admin users have signed in once
-- so their auth.users rows exist.
-- ============================================================================

-- ---------- Promote admins (replace emails with the actual ones used to sign up) ----------
update profiles set role = 'admin', full_name = 'Bhagyashree'
  where email = 'bhagyashree@rdarealty.com';

update profiles set role = 'admin', full_name = 'Rahul Dang'
  where email = 'carahuldang@gmail.com';

update profiles set role = 'admin', full_name = 'Rohan'
  where email = 'rohan@rdarealty.com';

-- ---------- Sample projects (one MahaRERA, one pre-launch) ----------
insert into projects (source, maharera_id, name, builder_name, locality, city, pin_code,
                      status, possession_date, total_units, bhk_config,
                      price_min, price_max, carpet_area_min, carpet_area_max, amenities)
values
  ('maharera_auto', 'P52100012345', 'Skyline Heights', 'Skyline Builders',
   'Baner', 'Pune', '411045', 'under_construction', '2027-06-30', 240,
   '{"2BHK": {"area":[650,780],"price":[7500000,9200000]}, "3BHK": {"area":[1050,1280],"price":[12500000,15500000]}}',
   7500000, 15500000, 650, 1280,
   array['Swimming pool','Gym','Club house','Kids play area','24x7 security']),

  ('manual_prelaunch', null, 'Greenfield Pre-launch', 'Pristine Estates',
   'Wakad', 'Pune', '411057', 'pre_launch', '2028-12-31', 180,
   '{"2BHK": {"area":[700,820],"price":[8000000,9500000]}}',
   8000000, 9500000, 700, 820,
   array['Landscape garden','Yoga deck','EV charging']);

-- ---------- Sample lead (unassigned) ----------
insert into leads (source, source_detail, name, phone, location_interest, pin_code_interest,
                   budget_min, budget_max, bhk_interest, lead_quality, call_status, remarks)
values
  ('whatsapp_group', 'Shared by partner Amit on 2026-05-28',
   'Test Client', '+91-9999900001', 'Baner', '411045',
   7000000, 9000000, '2BHK', 'unverified', 'not_called',
   'Test lead from seed. Replace with real data.');
