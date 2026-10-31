-- Migration 0017: Add phone, aadhar_number, and email columns to profiles
-- Supports storing client and contractor contact and identity verification info

ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS aadhar_number text,
  ADD COLUMN IF NOT EXISTS email text;

-- Update handle_new_user trigger function to populate phone, aadhaar, and email from raw_user_meta_data
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  requested_role text := new.raw_user_meta_data->>'role';
  final_role public.user_role;
  parsed_phone text := new.raw_user_meta_data->>'phone';
  parsed_aadhaar text := COALESCE(new.raw_user_meta_data->>'aadhaar', new.raw_user_meta_data->>'aadhar_number');
  parsed_email text := COALESCE(new.email, new.raw_user_meta_data->>'email');
BEGIN
  final_role := CASE WHEN requested_role = 'contractor'
                     THEN 'contractor'::public.user_role
                     ELSE 'client'::public.user_role END;

  INSERT INTO public.profiles (
    id,
    role,
    full_name,
    city,
    company_name,
    phone,
    aadhar_number,
    email,
    bio
  )
  VALUES (
    new.id,
    final_role,
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'city',
    new.raw_user_meta_data->>'company_name',
    parsed_phone,
    parsed_aadhaar,
    parsed_email,
    json_build_object(
      'phone', parsed_phone,
      'aadhaar', parsed_aadhaar,
      'email', parsed_email
    )::text
  );

  INSERT INTO public.wallets (user_id, kind) VALUES (new.id, 'user');
  RETURN new;
END; $$;
