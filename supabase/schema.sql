-- SmashHub Badminton Court Booking Schema (PostgreSQL / Supabase)
-- Run this in your Supabase SQL Editor to enable atomic double-booking prevention.

-- 1. Enable btree_gist for exclusion constraints combining UUID and TSTZRANGE
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 2. Courts table
CREATE TABLE IF NOT EXISTS public.courts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  venue_name TEXT NOT NULL DEFAULT 'SmashHub Arena',
  location TEXT NOT NULL DEFAULT 'Downtown Sports Complex',
  description TEXT NOT NULL,
  surface_type TEXT NOT NULL CHECK (surface_type IN ('synthetic_mat', 'hardwood', 'acrylic')),
  is_indoor BOOLEAN NOT NULL DEFAULT true,
  has_ac BOOLEAN NOT NULL DEFAULT true,
  hourly_rate_cents INTEGER NOT NULL CHECK (hourly_rate_cents > 0),
  peak_rate_cents INTEGER NOT NULL CHECK (peak_rate_cents >= hourly_rate_cents),
  open_hour INTEGER NOT NULL DEFAULT 6 CHECK (open_hour >= 0 AND open_hour <= 22),
  close_hour INTEGER NOT NULL DEFAULT 22 CHECK (close_hour > open_hour AND close_hour <= 24),
  amenities TEXT[] NOT NULL DEFAULT '{}',
  image_url TEXT NOT NULL,
  rating NUMERIC(2,1) NOT NULL DEFAULT 4.8,
  review_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Bookings table with database-level double-booking prevention
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT UNIQUE NOT NULL,
  court_id UUID NOT NULL REFERENCES public.courts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL DEFAULT 'Player',
  user_email TEXT NOT NULL DEFAULT '',
  booking_date DATE NOT NULL,
  start_hour INTEGER NOT NULL CHECK (start_hour >= 0 AND start_hour <= 23),
  end_hour INTEGER NOT NULL CHECK (end_hour > start_hour AND end_hour <= 24),
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  slot_range TSTZRANGE GENERATED ALWAYS AS (tstzrange(start_time, end_time, '[)')) STORED,
  addon_racket_count INTEGER NOT NULL DEFAULT 0 CHECK (addon_racket_count >= 0 AND addon_racket_count <= 4),
  addon_shuttle_tube BOOLEAN NOT NULL DEFAULT false,
  total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ,

  -- Atomic overlap guard: rejects concurrent double bookings with SQLSTATE 23P01
  CONSTRAINT no_overlapping_court_bookings
    EXCLUDE USING gist (
      court_id WITH =,
      slot_range WITH &&
    ) WHERE (status <> 'cancelled')
);

CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON public.bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_court_date ON public.bookings(court_id, booking_date);

-- 4. Row Level Security (RLS)
ALTER TABLE public.courts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active courts" ON public.courts;
CREATE POLICY "Public can view active courts"
  ON public.courts FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Users can view their own bookings" ON public.bookings;
CREATE POLICY "Users can view their own bookings"
  ON public.bookings FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own bookings" ON public.bookings;
CREATE POLICY "Users can insert their own bookings"
  ON public.bookings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can cancel their own bookings" ON public.bookings;
CREATE POLICY "Users can cancel their own bookings"
  ON public.bookings FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. Seed 6 commercial-grade badminton courts
INSERT INTO public.courts (
  slug, name, venue_name, location, description, surface_type,
  is_indoor, has_ac, hourly_rate_cents, peak_rate_cents,
  open_hour, close_hour, amenities, image_url, rating, review_count
) VALUES
(
  'arena-pro-1',
  'Court 1 — Yonex Championship Mat',
  'SmashHub Central Arena',
  'Downtown Sports District',
  'Tournament-grade BWF-certified 5mm synthetic PVC mat with anti-glare 1200-lux LED overhead arrays and high-ceiling clearance.',
  'synthetic_mat', true, true, 2400, 3200, 6, 22,
  ARRAY['BWF 5mm Mat', 'Climate Controlled', '1200-Lux Anti-Glare LED', 'Locker & Showers', 'Pro Shop'],
  'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80',
  4.9, 148
),
(
  'arena-pro-2',
  'Court 2 — Shock-Absorb Maple',
  'SmashHub Central Arena',
  'Downtown Sports District',
  'Sprung Canadian maple hardwood subfloor engineered for knee protection during high-intensity doubles rallies.',
  'hardwood', true, true, 2200, 2900, 6, 22,
  ARRAY['Sprung Maple Floor', 'Climate Controlled', 'Electronic Scoreboard', 'Water Refill Station'],
  'https://images.unsplash.com/photo-1613918108466-292b78a8ef95?auto=format&fit=crop&w=1200&q=80',
  4.8, 112
),
(
  'velocity-bay-3',
  'Bay 3 — Velocity Training Court',
  'SmashHub Northside',
  'Tech Park Boulevard',
  'Equipped with shuttle-speed radar display and wide side-aisles for footwork drills and coaching sessions.',
  'synthetic_mat', true, true, 2000, 2700, 6, 22,
  ARRAY['BWF Pro Mat', 'Climate Controlled', 'Coach Viewing Deck', 'Free Parking'],
  'https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?auto=format&fit=crop&w=1200&q=80',
  4.7, 89
),
(
  'skyline-court-4',
  'Court 4 — Skyline Loft',
  'SmashHub Northside',
  'Tech Park Boulevard',
  'Sunlit acoustic-treated indoor court with blackout blinds and extra-wide doubles run-off zones.',
  'hardwood', true, false, 1800, 2400, 6, 22,
  ARRAY['Hardwood Floor', 'High-Flow Ventilation', 'Cafe Lounge', 'Free Parking'],
  'https://images.unsplash.com/photo-1521537634581-0dced2fee2ef?auto=format&fit=crop&w=1200&q=80',
  4.6, 64
),
(
  'apex-singles-5',
  'Court 5 — Apex Pro Singles',
  'SmashHub East Pavilion',
  'Riverside Athletics Hub',
  'Dedicated fast-paced court calibrated for competitive singles and tournament prep with instant replay mounts.',
  'synthetic_mat', true, true, 2300, 3000, 6, 22,
  ARRAY['BWF Pro Mat', 'Climate Controlled', 'Camera Mounts', 'Physio Ice Station'],
  'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80',
  4.9, 97
),
(
  'breeze-pavilion-6',
  'Court 6 — Covered Breeze Pavilion',
  'SmashHub East Pavilion',
  'Riverside Athletics Hub',
  'Semi-outdoor wind-shielded acrylic court ideal for casual evening rallies and community social play.',
  'acrylic', false, false, 1400, 1900, 6, 21,
  ARRAY['Cushioned Acrylic', 'Wind-Shielded', 'Night Floodlights', 'Racket Rental'],
  'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1200&q=80',
  4.5, 53
)
ON CONFLICT (slug) DO NOTHING;
