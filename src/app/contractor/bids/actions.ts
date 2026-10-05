'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { computeBidMilestones } from '@/lib/bids/compute-bid-milestones';

type ActionResult = { ok: true } | { ok: false; error: string };

const milestoneSchema = z.object({
  title: z.string().min(1).max(80),
  percentage: z.number().positive().max(100),
});

const bidSchema = z.object({
  price: z.number().positive(),
  timeline_days: z.number().int().positive(),
  note: z.string().max(1000).optional().default(''),
  proposed_milestones: z.array(milestoneSchema).min(1),
});

export async function submitBid(
  tenderId: string,
  input: z.infer<typeof bidSchema>
): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { ok: false, error: 'Not authenticated' };

    // 1. Validate input
    const parsed = bidSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0].message };
    }
    const data = parsed.data;

    // 2. Validate milestones sum to 100
    const mathCheck = computeBidMilestones(data.price, data.proposed_milestones);
    if (!mathCheck.isValid) {
      return { ok: false, error: mathCheck.error || 'Invalid milestone split' };
    }

    // 3. Ensure tender is published and we are a contractor
    const { data: tender, error: tErr } = await supabase
      .from('tenders')
      .select('status')
      .eq('id', tenderId)
      .single();

    if (tErr || !tender) return { ok: false, error: 'Tender not found' };
    if (tender.status !== 'published') return { ok: false, error: 'Tender is not open for bidding' };

    // RLS handles the rest (contractor_id must be auth.uid(), role must be contractor, bids must be unique per contractor+tender)
    const { error: insertErr } = await supabase.from('bids').insert({
      tender_id: tenderId,
      contractor_id: user.id,
      price: data.price,
      timeline_days: data.timeline_days,
      note: data.note,
      proposed_milestones: data.proposed_milestones,
      status: 'submitted',
    });

    if (insertErr) {
      // Check if unique constraint violation
      if (insertErr.code === '23505') {
        return { ok: false, error: 'You have already placed a bid on this tender.' };
      }
      return { ok: false, error: 'Failed to submit bid' };
    }

    revalidatePath('/contractor/tenders');
    revalidatePath(`/contractor/tenders/${tenderId}`);
    revalidatePath('/contractor/bids');

    return { ok: true };
  } catch (error) {
    console.error('submitBid error:', error);
    return { ok: false, error: 'An unexpected error occurred' };
  }
}

export async function updateBid(
  bidId: string,
  input: z.infer<typeof bidSchema>
): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    
    // 1. Validate input
    const parsed = bidSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const data = parsed.data;

    // 2. Validate milestones
    const mathCheck = computeBidMilestones(data.price, data.proposed_milestones);
    if (!mathCheck.isValid) return { ok: false, error: mathCheck.error || 'Invalid milestone split' };

    // Update. RLS `bids_update_contractor` enforces status = 'submitted' and contractor_id = auth.uid()
    const { error: updateErr, data: updatedBid } = await supabase
      .from('bids')
      .update({
        price: data.price,
        timeline_days: data.timeline_days,
        note: data.note,
        proposed_milestones: data.proposed_milestones,
      })
      .eq('id', bidId)
      .select('tender_id')
      .single();

    if (updateErr || !updatedBid) {
      return { ok: false, error: 'Failed to update bid. It may no longer be editable.' };
    }

    revalidatePath('/contractor/tenders');
    revalidatePath(`/contractor/tenders/${updatedBid.tender_id}`);
    revalidatePath('/contractor/bids');

    return { ok: true };
  } catch (error) {
    console.error('updateBid error:', error);
    return { ok: false, error: 'An unexpected error occurred' };
  }
}

export async function withdrawBid(bidId: string): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    
    // Update. RLS enforces status = 'submitted' and contractor_id = auth.uid()
    const { error: updateErr, data: updatedBid } = await supabase
      .from('bids')
      .update({ status: 'withdrawn' })
      .eq('id', bidId)
      .select('tender_id')
      .single();

    if (updateErr || !updatedBid) {
      return { ok: false, error: 'Failed to withdraw bid. It may no longer be editable.' };
    }

    revalidatePath('/contractor/tenders');
    revalidatePath(`/contractor/tenders/${updatedBid.tender_id}`);
    revalidatePath('/contractor/bids');

    return { ok: true };
  } catch (error) {
    console.error('withdrawBid error:', error);
    return { ok: false, error: 'An unexpected error occurred' };
  }
}
