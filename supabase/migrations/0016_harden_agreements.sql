-- Migration 0016: Harden agreements updates
-- Drop the update policy on agreements since all updates must go through
-- edit_agreement and accept_agreement SECURITY DEFINER functions.

drop policy if exists agreements_update on public.agreements;
