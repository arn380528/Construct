'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function submitReview(tenderId: string, revieweeId: string, rating: number, comment: string) {
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Rating must be an integer between 1 and 5' };
  }
  if (typeof comment !== 'string') {
    return { ok: false, error: 'Invalid comment' };
  }
  if (comment.length > 2000) {
    return { ok: false, error: 'Comment must be at most 2000 characters' };
  }

  const supabase = await createClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();

  if (authError || !userData?.user) {
    return { ok: false, error: 'Not authenticated' };
  }

  const reviewerId = userData.user.id;

  // Verify tender status and participation
  const { data: tender, error: tenderError } = await supabase
    .from('tenders')
    .select(`
      status,
      client_id,
      awarded_bid_id,
      bids!tenders_awarded_bid_fk(contractor_id)
    `)
    .eq('id', tenderId)
    .single();

  if (tenderError || !tender) {
    return { ok: false, error: 'Tender not found' };
  }

  if (tender.status !== 'completed') {
    return { ok: false, error: 'Tender is not completed' };
  }

  // @ts-expect-error bids is joined as an object here because awarded_bid_id points to a single bid
  const contractorId = tender.bids?.contractor_id;

  const isClient = tender.client_id === reviewerId;
  const isContractor = contractorId === reviewerId;

  if (!isClient && !isContractor) {
    return { ok: false, error: 'Not a participant in this tender' };
  }

  const expectedReviewee = isClient ? contractorId : tender.client_id;
  if (revieweeId !== expectedReviewee) {
    return { ok: false, error: 'Invalid reviewee' };
  }

  // Insert review
  const { error: insertError } = await supabase
    .from('reviews')
    .insert({
      tender_id: tenderId,
      reviewer_id: reviewerId,
      reviewee_id: revieweeId,
      rating,
      comment: comment || null
    });

  if (insertError) {
    if (insertError.code === '23505') { // unique violation
      return { ok: false, error: 'You have already reviewed this tender.' };
    }
    console.error('Error submitting review:', insertError);
    return { ok: false, error: insertError.message };
  }

  revalidatePath('/client/tenders/' + tenderId);
  revalidatePath('/contractor/tenders/' + tenderId);
  return { ok: true };
}
