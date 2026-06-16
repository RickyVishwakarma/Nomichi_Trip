-- ===========================================================================
-- Nomichi Trip Desk — seed data
-- ---------------------------------------------------------------------------
-- Run AFTER schema.sql, in the Supabase SQL editor.
-- Ships 4 trips (3 open, 1 closed) and 6 leads spread across the pipeline,
-- with a few call-log notes, so the app is usable the moment it loads.
--
-- Leads start unassigned (owner_id is null). Once you create your admin
-- account you can assign them to yourself from the lead detail page.
-- ===========================================================================

-- Fixed UUIDs so leads can reference trips without a lookup.
insert into trips (id, name, destination, start_date, end_date, price_inr, total_seats, status, description)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'Slow Spiti',
    'Spiti Valley, Himachal Pradesh',
    '2026-09-12', '2026-09-20',
    68500, 12, 'open',
    'Cold desert mornings, monasteries on the ridge, and long quiet drives. A small group, no rush.'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'Backwaters and Filter Coffee',
    'Kochi and Alleppey, Kerala',
    '2026-10-03', '2026-10-09',
    52000, 10, 'open',
    'Houseboat nights, market walks, and homes that cook for you. Kerala at the pace it was meant to be seen.'
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    'Meghalaya Living Roots',
    'Shillong and Cherrapunji, Meghalaya',
    '2026-11-14', '2026-11-21',
    61000, 8, 'open',
    'Root bridges you walk across, rain you learn to like, and villages that keep their own time.'
  ),
  (
    '44444444-4444-4444-4444-444444444444',
    'Rann Full Moon',
    'Kutch, Gujarat',
    '2026-01-10', '2026-01-15',
    47500, 14, 'closed',
    'A white salt desert under a full moon, craft villages by day, folk music by night. This batch is full.'
  );

-- Leads across the pipeline. trip_id points at the trips above.
insert into leads (id, name, phone, email, trip_id, group_type, preferred_month, hopes, status, created_at)
values
  (
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Ananya Rao', '+919845012345', 'ananya.rao@example.com',
    '11111111-1111-1111-1111-111111111111', 'friends', 'September',
    'I want a trip where we are not glued to an itinerary. Long drives, good food, time to just sit.',
    'qualified', now() - interval '6 days'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000002',
    'Rohit Menon', '+919900112233', 'rohit.menon@example.com',
    '22222222-2222-2222-2222-222222222222', 'couple', 'October',
    'First trip together after a long year. Quiet, warm, a little romantic. Nothing loud.',
    'vibe_check_sent', now() - interval '4 days'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000003',
    'Priya Nair', '+919812345678', 'priya.nair@example.com',
    '33333333-3333-3333-3333-333333333333', 'solo', 'November',
    'Going solo for the first time. I want to feel safe but also meet a few good people.',
    'contacted', now() - interval '2 days'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000004',
    'The Sharma Family', '+919711122334', 'sharma.family@example.com',
    '22222222-2222-2222-2222-222222222222', 'family', 'October',
    'Two kids, two grandparents. We need slow and comfortable, with food everyone can eat.',
    'new', now() - interval '1 day'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000005',
    'Karan Gupta', '+919833445566', 'karan.gupta@example.com',
    '11111111-1111-1111-1111-111111111111', 'friends', 'September',
    'Honestly we want a party trip with a lot of nightlife and back-to-back activities.',
    'not_a_fit', now() - interval '5 days'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000006',
    'Meera Iyer', '+919898989898', 'meera.iyer@example.com',
    '33333333-3333-3333-3333-333333333333', 'solo', 'November',
    'I read for a living and I want a week where the loudest thing is the rain. That is it.',
    'confirmed', now() - interval '8 days'
  );

-- A few touchpoints so the call log is not empty on first open.
insert into touchpoints (lead_id, note, next_action, created_at)
values
  (
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Called, lovely chat. Travelling with two college friends. Flexible on dates within September.',
    'Send the Spiti day-by-day and the kit list.',
    now() - interval '5 days'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000002',
    'Picked up on the second try. Anniversary trip. Asked about the houseboat being private.',
    'Share the couple-friendly room note and the vibe-check question set.',
    now() - interval '3 days'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000006',
    'Confirmed and paid the deposit. Wants a window seat on the Shillong drive and a quiet room.',
    'Add the room and seat note to the trip handover sheet.',
    now() - interval '6 days'
  );

-- Backfill a "created" activity row for each seeded lead so the timeline reads well.
insert into lead_activity (lead_id, kind, detail, created_at)
select id, 'created', 'Lead came in from the enquiry form.', created_at
from leads;
