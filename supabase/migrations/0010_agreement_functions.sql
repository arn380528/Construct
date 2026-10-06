-- Migration 0010: Agreement editing and acceptance

-- Remove direct UPDATE on agreements for standard users
DROP POLICY IF EXISTS "agreements_update" ON public.agreements;

-- Editing the text after one party has accepted clears BOTH acceptances, forcing re-review.
CREATE OR REPLACE FUNCTION public.edit_agreement(
  p_agreement_id uuid, p_work_terms text, p_finance_terms text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_bid_participant(
    (SELECT bid_id FROM public.agreements WHERE id = p_agreement_id)
  ) THEN
    RAISE EXCEPTION 'Not authorized to edit this agreement';
  END IF;

  UPDATE public.agreements SET
    work_terms = p_work_terms,
    finance_terms = p_finance_terms,
    client_accepted_at = NULL, client_accepted_name = NULL,
    contractor_accepted_at = NULL, contractor_accepted_name = NULL,
    status = 'pending_acceptance'
  WHERE id = p_agreement_id AND status IN ('draft', 'pending_acceptance');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Agreement cannot be edited in its current state';
  END IF;
END;
$$;

-- Accept agreement logic
CREATE OR REPLACE FUNCTION public.accept_agreement(p_agreement_id uuid, p_full_name text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_bid_id uuid;
  v_client_id uuid;
  v_contractor_id uuid;
  v_is_client boolean;
  v_other_accepted boolean;
BEGIN
  SELECT a.bid_id, t.client_id, b.contractor_id
    INTO v_bid_id, v_client_id, v_contractor_id
  FROM public.agreements a
  JOIN public.bids b ON b.id = a.bid_id
  JOIN public.tenders t ON t.id = a.tender_id
  WHERE a.id = p_agreement_id;

  IF v_bid_id IS NULL THEN 
    RAISE EXCEPTION 'Agreement not found'; 
  END IF;
  
  IF auth.uid() NOT IN (v_client_id, v_contractor_id) THEN
    RAISE EXCEPTION 'Not authorized to accept this agreement';
  END IF;

  v_is_client := (auth.uid() = v_client_id);

  IF v_is_client THEN
    UPDATE public.agreements
      SET client_accepted_at = now(), client_accepted_name = p_full_name
      WHERE id = p_agreement_id;
  ELSE
    UPDATE public.agreements
      SET contractor_accepted_at = now(), contractor_accepted_name = p_full_name
      WHERE id = p_agreement_id;
  END IF;

  SELECT (client_accepted_at IS NOT NULL AND contractor_accepted_at IS NOT NULL)
    INTO v_other_accepted
  FROM public.agreements WHERE id = p_agreement_id;

  IF v_other_accepted THEN
    UPDATE public.agreements SET status = 'active' WHERE id = p_agreement_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.edit_agreement(uuid, text, text) FROM public;
REVOKE ALL ON FUNCTION public.accept_agreement(uuid, text) FROM public;
GRANT EXECUTE ON FUNCTION public.edit_agreement(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_agreement(uuid, text) TO authenticated;

-- Migration 0011: Agreement PDFs bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'agreement-pdfs', 
  'agreement-pdfs', 
  false, 
  10485760, -- 10 MB limit
  array['application/pdf']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY agreement_pdfs_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'agreement-pdfs'
  AND public.is_bid_participant(((storage.foldername(name))[1])::uuid)
);

CREATE POLICY agreement_pdfs_select ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'agreement-pdfs'
  AND (public.is_admin() OR public.is_bid_participant(((storage.foldername(name))[1])::uuid))
);
