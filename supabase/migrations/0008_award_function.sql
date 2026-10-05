-- Migration 0008: award_bid function
--
-- Atomically awards a tender to a bid:
-- 1. Sets accepted bid status to 'accepted'
-- 2. Sets other submitted bids to 'rejected'
-- 3. Updates tender status to 'awarded' and links the bid
-- 4. Replaces the tender's milestones with the accepted bid's proposed_milestones

CREATE OR REPLACE FUNCTION public.award_bid(p_bid_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_tender_id uuid;
  v_client_id uuid;
  v_status public.tender_status;
  v_milestones jsonb;
BEGIN
  -- Lock the bid and tender rows for update to prevent concurrent race conditions
  SELECT b.tender_id, t.client_id, t.status
    INTO v_tender_id, v_client_id, v_status
  FROM public.bids b 
  JOIN public.tenders t ON t.id = b.tender_id
  WHERE b.id = p_bid_id
  FOR UPDATE OF b, t;

  IF v_tender_id IS NULL THEN
    RAISE EXCEPTION 'Bid not found';
  END IF;
  
  IF v_client_id <> auth.uid() THEN
    RAISE EXCEPTION 'Not authorized to award this tender';
  END IF;
  
  IF v_status <> 'published' THEN
    RAISE EXCEPTION 'Tender is not open for awarding (status: %)', v_status;
  END IF;

  -- 1. Accept the winning bid
  UPDATE public.bids SET status = 'accepted' WHERE id = p_bid_id;
  
  -- 2. Reject all other submitted bids on this tender
  UPDATE public.bids SET status = 'rejected'
    WHERE tender_id = v_tender_id AND id <> p_bid_id AND status = 'submitted';

  -- 3. Award the tender
  UPDATE public.tenders SET status = 'awarded', awarded_bid_id = p_bid_id
    WHERE id = v_tender_id;

  -- 4. Replace canonical milestones with the accepted bid's proposed split
  SELECT proposed_milestones INTO v_milestones FROM public.bids WHERE id = p_bid_id;

  DELETE FROM public.milestones WHERE tender_id = v_tender_id;
  
  INSERT INTO public.milestones (tender_id, seq, title, percentage, status)
  SELECT 
    v_tender_id, 
    row_number() over (), 
    (m->>'title'), 
    (m->>'percentage')::numeric, 
    'pending'
  FROM jsonb_array_elements(v_milestones) AS m;
END;
$$;

-- Restrict execution to authenticated users only
REVOKE ALL ON FUNCTION public.award_bid(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.award_bid(uuid) TO authenticated;

-- Tighten the bids_update policy:
-- Clients can no longer directly update bids via the client; they must use award_bid.
DROP POLICY IF EXISTS "bids_update" ON public.bids;
CREATE POLICY "bids_update_contractor" ON public.bids FOR UPDATE TO authenticated
  USING (contractor_id = auth.uid() AND status = 'submitted')
  WITH CHECK (contractor_id = auth.uid() AND status IN ('submitted', 'withdrawn'));
