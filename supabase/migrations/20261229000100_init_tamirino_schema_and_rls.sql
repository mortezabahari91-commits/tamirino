-- ============================================================================
-- Tamirino (تعمیرینو) — Phase 2 Database Schema & Authorization Migration
-- Target: Supabase PostgreSQL
--
-- Creates:
--   1. public.workshops
--   2. public.profiles (1:1 with auth.users, N:1 with public.workshops)
--   3. public.orders (scoped by workshop_id, constrained statuses & costs)
--   4. Automatic updated_at maintenance trigger on public.orders
--   5. Least-privilege table/column grants & Row Level Security (RLS) policies
-- ============================================================================

-- Ensure gen_random_uuid() is available (pre-installed in Supabase via pgcrypto)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

CREATE TABLE public.workshops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL,
  address text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT workshops_name_not_blank CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT workshops_city_not_blank CHECK (char_length(btrim(city)) > 0),
  CONSTRAINT workshops_address_not_blank CHECK (address IS NULL OR char_length(btrim(address)) > 0),
  CONSTRAINT workshops_phone_not_blank CHECK (phone IS NULL OR char_length(btrim(phone)) > 0)
);

COMMENT ON TABLE public.workshops IS
  'Mobile phone repair workshops (tenants) in Tamirino.';

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  workshop_id uuid NOT NULL REFERENCES public.workshops(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT profiles_full_name_not_blank CHECK (char_length(btrim(full_name)) > 0)
);

COMMENT ON TABLE public.profiles IS
  'Maps each authenticated Supabase user to exactly one repair workshop.';

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workshop_id uuid NOT NULL REFERENCES public.workshops(id) ON DELETE RESTRICT,
  order_number text NOT NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  device_brand text NOT NULL,
  device_model text NOT NULL,
  device_color text NOT NULL,
  device_imei text,
  reported_issue text NOT NULL,
  technician_note text,
  estimated_cost_toman integer NOT NULL,
  status text NOT NULL DEFAULT 'پذیرش شده',
  registered_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT orders_workshop_order_number_unique UNIQUE (workshop_id, order_number),
  CONSTRAINT orders_order_number_not_blank CHECK (char_length(btrim(order_number)) > 0),
  CONSTRAINT orders_customer_name_not_blank CHECK (char_length(btrim(customer_name)) > 0),
  CONSTRAINT orders_customer_phone_not_blank CHECK (char_length(btrim(customer_phone)) > 0),
  CONSTRAINT orders_device_brand_not_blank CHECK (char_length(btrim(device_brand)) > 0),
  CONSTRAINT orders_device_model_not_blank CHECK (char_length(btrim(device_model)) > 0),
  CONSTRAINT orders_device_color_not_blank CHECK (char_length(btrim(device_color)) > 0),
  CONSTRAINT orders_device_imei_not_blank CHECK (device_imei IS NULL OR char_length(btrim(device_imei)) > 0),
  CONSTRAINT orders_reported_issue_not_blank CHECK (char_length(btrim(reported_issue)) > 0),
  CONSTRAINT orders_estimated_cost_non_negative CHECK (estimated_cost_toman >= 0),
  CONSTRAINT orders_status_valid CHECK (
    status IN (
      'پذیرش شده',
      'در حال بررسی',
      'در حال تعمیر',
      'آماده تحویل',
      'تحویل شده'
    )
  )
);

COMMENT ON TABLE public.orders IS
  'Mobile phone repair orders strictly isolated per workshop via RLS.';
COMMENT ON COLUMN public.orders.customer_phone IS
  'Customer phone number preserved as text to retain leading zeros and formatting.';
COMMENT ON COLUMN public.orders.device_imei IS
  'Optional device IMEI preserved as text to retain leading zeros and exact 15-digit string.';
COMMENT ON COLUMN public.orders.estimated_cost_toman IS
  'Estimated repair cost stored as a non-negative integer in Iranian Toman.';

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

-- Speeds up profile-to-workshop lookups and foreign key maintenance
CREATE INDEX idx_profiles_workshop_id
  ON public.profiles (workshop_id);

-- Primary orders list query: filter by workshop_id, sort newest first
CREATE INDEX idx_orders_workshop_registered_at
  ON public.orders (workshop_id, registered_at DESC);

-- Status filter tabs scoped to a workshop
CREATE INDEX idx_orders_workshop_status
  ON public.orders (workshop_id, status);

-- Fast phone-number lookup scoped to a workshop
CREATE INDEX idx_orders_workshop_customer_phone
  ON public.orders (workshop_id, customer_phone);

-- ============================================================================
-- 3. AUTOMATIC updated_at TRIGGER ON public.orders
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_orders_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orders_set_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_orders_updated_at();

-- ============================================================================
-- 4. LEAST-PRIVILEGE TABLE & COLUMN GRANTS
-- ============================================================================

-- Explicitly revoke any default privileges from PUBLIC, anon, and authenticated
-- before granting the exact minimum privileges required.
REVOKE ALL ON TABLE public.workshops FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.profiles  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.orders    FROM PUBLIC, anon, authenticated;

-- Anonymous users receive ZERO table privileges on application data.
-- Authenticated users receive:
--   - workshops: SELECT only
--   - profiles:  SELECT only (cannot change workshop_id or mutate profile)
--   - orders:    SELECT, plus column-level UPDATE on (status) ONLY
--                (never table-level UPDATE, INSERT, or DELETE)
GRANT SELECT ON TABLE public.workshops TO authenticated;
GRANT SELECT ON TABLE public.profiles  TO authenticated;
GRANT SELECT ON TABLE public.orders    TO authenticated;
GRANT UPDATE (status) ON TABLE public.orders TO authenticated;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.workshops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders    ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- public.profiles policies
-- Non-recursive: references only auth.uid() directly.
-- Users without a profile row receive zero rows.
-- No INSERT / UPDATE / DELETE policies exist.
-- ----------------------------------------------------------------------------
CREATE POLICY profiles_select_own
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- public.workshops policies
-- Non-recursive: queries public.profiles (whose own policy checks auth.uid()).
-- Users without a profile row fail EXISTS and receive zero rows.
-- No INSERT / UPDATE / DELETE policies exist.
-- ----------------------------------------------------------------------------
CREATE POLICY workshops_select_own
  ON public.workshops
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND p.workshop_id = public.workshops.id
    )
  );

-- ----------------------------------------------------------------------------
-- public.orders policies
-- Non-recursive: derives workshop membership exclusively from auth.uid()
-- joined against public.profiles. Never trusts client-supplied workshop_id or
-- user-editable JWT metadata.
-- No INSERT / DELETE policies exist.
-- ----------------------------------------------------------------------------
CREATE POLICY orders_select_own_workshop
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND p.workshop_id = public.orders.workshop_id
    )
  );

CREATE POLICY orders_update_own_workshop_status
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND p.workshop_id = public.orders.workshop_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND p.workshop_id = public.orders.workshop_id
    )
  );
