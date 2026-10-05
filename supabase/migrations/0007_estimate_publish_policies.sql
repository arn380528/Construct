-- Migration 0007: can_publish_tender function (defense-in-depth)
--
-- The actual draft -> published transition is performed by the publishTender
-- server action (publish-actions.ts), which checks can_publish_tender before
-- updating. This DB function serves as defense-in-depth — the logic lives in
-- one place (the server action) and is easy to extend in Week 4.

CREATE OR REPLACE FUNCTION public.can_publish_tender(tid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.estimates e
    WHERE e.tender_id = tid AND jsonb_array_length(e.line_items) > 0
  )
$$;
