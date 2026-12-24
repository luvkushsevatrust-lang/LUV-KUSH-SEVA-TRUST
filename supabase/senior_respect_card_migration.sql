-- ==============================================================================
-- LUV KUSH SEVA TRUST - SENIOR CITIZEN RESPECT CARD (बुजुर्ग सम्मान कार्ड)
-- Safe, Isolated, Non-Destructive Supabase Migration
-- Existing tables (donations, applications, memberships, jobs, id_cards, etc.)
-- are NOT modified.
-- ==============================================================================

-- 1. Sequence for Automatic Card Numbers (LKST-SRC-2026-0001, ...)
CREATE SEQUENCE IF NOT EXISTS public.senior_respect_card_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.senior_respect_app_seq START WITH 1001 INCREMENT BY 1;

-- 2. Main Applications Table
CREATE TABLE IF NOT EXISTS public.senior_respect_applications (
  id TEXT PRIMARY KEY,
  application_number TEXT UNIQUE NOT NULL,
  card_number TEXT UNIQUE,
  verification_token TEXT UNIQUE,
  full_name TEXT NOT NULL,
  guardian_name TEXT NOT NULL,
  dob TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 50 AND age <= 125),
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  mobile TEXT NOT NULL,
  alternate_mobile TEXT,
  address TEXT NOT NULL,
  panchayat_ward TEXT NOT NULL,
  district TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Bihar',
  family_contact_name TEXT NOT NULL,
  emergency_contact TEXT NOT NULL,
  photo_url TEXT,
  id_proof_url TEXT,
  id_proof_name TEXT,
  special_assistance TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  issue_date TEXT,
  admin_remarks TEXT,
  rejection_reason TEXT,
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Assistance & Service Management Table (सहायता एवं सेवा प्रबंधन)
CREATE TABLE IF NOT EXISTS public.senior_respect_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id TEXT NOT NULL REFERENCES public.senior_respect_applications(id) ON DELETE CASCADE,
  card_number TEXT,
  beneficiary_name TEXT NOT NULL,
  service_type TEXT NOT NULL CHECK (
    service_type IN (
      'food_annadaan',
      'clothing_distribution',
      'health_assistance',
      'needy_elder_support',
      'respect_social_support'
    )
  ),
  service_date TEXT NOT NULL,
  details TEXT NOT NULL,
  location TEXT,
  provided_by TEXT NOT NULL DEFAULT 'Luv Kush Seva Trust',
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Indexes & Duplicate Registration Prevention
-- Blocks duplicate active/pending registrations with the same mobile + DOB
CREATE UNIQUE INDEX IF NOT EXISTS uq_senior_respect_mobile_dob
  ON public.senior_respect_applications (mobile, dob)
  WHERE status <> 'Rejected';

CREATE INDEX IF NOT EXISTS idx_senior_respect_status
  ON public.senior_respect_applications (status);

CREATE INDEX IF NOT EXISTS idx_senior_respect_card_number
  ON public.senior_respect_applications (card_number);

CREATE INDEX IF NOT EXISTS idx_senior_respect_mobile
  ON public.senior_respect_applications (mobile);

CREATE INDEX IF NOT EXISTS idx_senior_respect_services_app
  ON public.senior_respect_services (application_id);

CREATE INDEX IF NOT EXISTS idx_senior_respect_services_type
  ON public.senior_respect_services (service_type);

-- 5. Hardened Row Level Security (Personal Info Restricted to Authorized Admin Only)
ALTER TABLE public.senior_respect_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senior_respect_services ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.senior_respect_applications FROM anon;
REVOKE ALL ON public.senior_respect_services FROM anon;

DO $$
BEGIN
  -- Service role full access
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'senior_respect_applications'
      AND policyname = 'Service role full access senior_respect_applications'
  ) THEN
    CREATE POLICY "Service role full access senior_respect_applications"
      ON public.senior_respect_applications
      FOR ALL TO service_role
      USING (true) WITH CHECK (true);
  END IF;

  -- Authenticated Trust Admins only (blocks public table dumps of private elder PII)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'senior_respect_applications'
      AND policyname = 'Authenticated admins manage senior_respect_applications'
  ) THEN
    CREATE POLICY "Authenticated admins manage senior_respect_applications"
      ON public.senior_respect_applications
      FOR ALL TO authenticated
      USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
      WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'senior_respect_services'
      AND policyname = 'Service role full access senior_respect_services'
  ) THEN
    CREATE POLICY "Service role full access senior_respect_services"
      ON public.senior_respect_services
      FOR ALL TO service_role
      USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'senior_respect_services'
      AND policyname = 'Authenticated admins manage senior_respect_services'
  ) THEN
    CREATE POLICY "Authenticated admins manage senior_respect_services"
      ON public.senior_respect_services
      FOR ALL TO authenticated
      USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
      WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
  END IF;
END $$;

-- 6. Secure Storage Bucket for Photos & ID Proofs (Private Bucket)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'senior-respect-media',
  'senior-respect-media',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Admins read senior_respect_media'
  ) THEN
    CREATE POLICY "Admins read senior_respect_media"
      ON storage.objects FOR SELECT TO authenticated
      USING (
        bucket_id = 'senior-respect-media'
        AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
      );
  END IF;
END $$;

-- 7. Helper: Automatic Card Number Generator RPC
CREATE OR REPLACE FUNCTION public.generate_senior_respect_card_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  seq_val BIGINT;
BEGIN
  seq_val := nextval('public.senior_respect_card_seq');
  RETURN 'LKST-SRC-' || EXTRACT(YEAR FROM NOW())::INT || '-' || LPAD(seq_val::TEXT, 4, '0');
END;
$$;

-- 8. Safe Public Registration RPC (Prevents Duplicate Registrations, Zero Direct Table Select)
CREATE OR REPLACE FUNCTION public.register_senior_respect_application(
  p_full_name TEXT,
  p_guardian_name TEXT,
  p_dob TEXT,
  p_age INTEGER,
  p_gender TEXT,
  p_mobile TEXT,
  p_alternate_mobile TEXT DEFAULT NULL,
  p_address TEXT DEFAULT '',
  p_panchayat_ward TEXT DEFAULT '',
  p_district TEXT DEFAULT 'Nalanda',
  p_state TEXT DEFAULT 'Bihar',
  p_family_contact_name TEXT DEFAULT '',
  p_emergency_contact TEXT DEFAULT '',
  p_photo_url TEXT DEFAULT NULL,
  p_id_proof_url TEXT DEFAULT NULL,
  p_id_proof_name TEXT DEFAULT NULL,
  p_special_assistance TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_mobile TEXT;
  v_existing_app TEXT;
  v_app_seq BIGINT;
  v_app_number TEXT;
  v_id TEXT;
BEGIN
  v_mobile := RIGHT(REGEXP_REPLACE(COALESCE(p_mobile, ''), '\D', '', 'g'), 10);
  IF LENGTH(v_mobile) <> 10 THEN
    RETURN jsonb_build_object('success', false, 'code', 'INVALID_MOBILE', 'error', 'Valid 10-digit mobile number is required.');
  END IF;

  -- Duplicate prevention check (same mobile + DOB OR same mobile + full_name for non-rejected records)
  SELECT application_number INTO v_existing_app
  FROM public.senior_respect_applications
  WHERE status <> 'Rejected'
    AND mobile = v_mobile
    AND (
      dob = p_dob
      OR LOWER(TRIM(full_name)) = LOWER(TRIM(p_full_name))
    )
  LIMIT 1;

  IF v_existing_app IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'DUPLICATE_REGISTRATION',
      'existingApplicationNumber', v_existing_app,
      'error', 'Application already exists with this mobile number and elder details.'
    );
  END IF;

  v_app_seq := nextval('public.senior_respect_app_seq');
  v_app_number := 'LKST-SRC-APP-' || EXTRACT(YEAR FROM NOW())::INT || '-' || LPAD(v_app_seq::TEXT, 4, '0');
  v_id := 'src-' || EXTRACT(EPOCH FROM NOW())::BIGINT || '-' || v_app_seq;

  INSERT INTO public.senior_respect_applications (
    id, application_number, full_name, guardian_name, dob, age, gender,
    mobile, alternate_mobile, address, panchayat_ward, district, state,
    family_contact_name, emergency_contact, photo_url, id_proof_url, id_proof_name,
    special_assistance, status
  ) VALUES (
    v_id, v_app_number, TRIM(p_full_name), TRIM(p_guardian_name), TRIM(p_dob), p_age, p_gender,
    v_mobile, NULLIF(TRIM(COALESCE(p_alternate_mobile, '')), ''), TRIM(p_address),
    TRIM(p_panchayat_ward), TRIM(p_district), COALESCE(NULLIF(TRIM(p_state), ''), 'Bihar'),
    TRIM(p_family_contact_name), RIGHT(REGEXP_REPLACE(COALESCE(p_emergency_contact, ''), '\D', '', 'g'), 10),
    p_photo_url, p_id_proof_url, p_id_proof_name,
    NULLIF(TRIM(COALESCE(p_special_assistance, '')), ''), 'Pending'
  );

  RETURN jsonb_build_object(
    'success', true,
    'id', v_id,
    'applicationNumber', v_app_number,
    'status', 'Pending'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_senior_respect_application(
  TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT
) TO anon, authenticated;

-- 9. ZERO-PII Public QR Code & Card Validity Verification RPC
-- NEVER returns mobile, address, DOB, emergency contact, or ID proof!
CREATE OR REPLACE FUNCTION public.verify_senior_respect_card(p_code TEXT)
RETURNS TABLE (
  application_number TEXT,
  card_number TEXT,
  full_name TEXT,
  status TEXT,
  issue_date TEXT,
  trust_name TEXT,
  founder_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT;
BEGIN
  v_clean := UPPER(REGEXP_REPLACE(TRIM(COALESCE(p_code, '')), '[^A-Za-z0-9\-]', '', 'g'));
  IF LENGTH(v_clean) < 6 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    a.application_number,
    a.card_number,
    a.full_name,
    a.status,
    a.issue_date,
    'Luv Kush Seva Trust, Rajgir, Bihar'::TEXT AS trust_name,
    'Satyendra Kumar'::TEXT AS founder_name
  FROM public.senior_respect_applications a
  WHERE UPPER(COALESCE(a.card_number, '')) = v_clean
     OR UPPER(a.application_number) = v_clean
     OR UPPER(COALESCE(a.verification_token, '')) = v_clean
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_senior_respect_card(TEXT) TO anon, authenticated;

-- 10. Public Self-Service Card Status & Download Lookup (Requires DOB Verification)
-- Returns ONLY card-face fields (no address, emergency contacts, or ID proof)
CREATE OR REPLACE FUNCTION public.lookup_senior_respect_card(p_query TEXT, p_dob TEXT)
RETURNS TABLE (
  id TEXT,
  application_number TEXT,
  card_number TEXT,
  full_name TEXT,
  status TEXT,
  issue_date TEXT,
  photo_url TEXT,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT;
  v_digits TEXT;
  v_dob TEXT;
BEGIN
  v_clean := UPPER(TRIM(COALESCE(p_query, '')));
  v_digits := RIGHT(REGEXP_REPLACE(COALESCE(p_query, ''), '\D', '', 'g'), 10);
  v_dob := TRIM(COALESCE(p_dob, ''));

  IF LENGTH(v_clean) < 6 OR LENGTH(v_dob) < 8 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.application_number,
    a.card_number,
    a.full_name,
    a.status,
    a.issue_date,
    a.photo_url,
    a.rejection_reason,
    a.created_at
  FROM public.senior_respect_applications a
  WHERE a.dob = v_dob
    AND (
      UPPER(COALESCE(a.card_number, '')) = v_clean
      OR UPPER(a.application_number) = v_clean
      OR (LENGTH(v_digits) = 10 AND a.mobile = v_digits)
    )
  ORDER BY a.created_at DESC
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.lookup_senior_respect_card(TEXT, TEXT) TO anon, authenticated;
