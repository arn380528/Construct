'use server';

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { computeEstimate } from '@/lib/ai/compute-estimate';
import { getRateRowsForCategory, validateLineItems } from '@/lib/ai/rate-lookup';

type ActionResult = { ok: true } | { ok: false; error: string };

/**
 * Save manual edits to an estimate's line items and milestones.
 * Recomputes totals server-side.
 */
export async function saveEstimateEdits(
  tenderId: string,
  editedLineItems: { rate_table_id: string; quantity: number; rationale: string }[],
  editedMilestones: { title: string; percentage: number }[]
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: 'Not authenticated' };

  // 1. Fetch tender to ensure it's a draft and belongs to user
  const { data: tender, error: tenderError } = await supabase
    .from('tenders')
    .select('client_id, status, category_id, city')
    .eq('id', tenderId)
    .single();

  if (tenderError || !tender) return { ok: false, error: 'Tender not found' };
  if (tender.client_id !== user.id) return { ok: false, error: 'Not your tender' };
  if (tender.status !== 'draft') return { ok: false, error: 'Tender is not a draft' };

  // 2. Fetch the allowed rate rows
  const city = tender.city || 'Nagpur';
  const rateRows = await getRateRowsForCategory(tender.category_id, city);
  const effectiveRateRows =
    rateRows.length > 0 ? rateRows : await getRateRowsForCategory(tender.category_id, 'Nagpur');

  // 3. Validate line items against rate rows
  const { valid, dropped } = validateLineItems(editedLineItems, effectiveRateRows);
  if (dropped.length > 0) {
    console.warn(`Dropped ${dropped.length} invalid rate_table_ids during estimate edit save`);
  }

  // 4. Compute totals and normalize milestones server-side
  const computed = computeEstimate(valid, editedMilestones);

  // 5. Update the estimates row
  const lineItemsJson = computed.lineItems.map((li) => ({
    rate_table_id: li.rate_table_id,
    item_name: li.item_name,
    unit: li.unit,
    quantity: li.quantity,
    rationale: li.rationale,
    rate_min: li.rate_min,
    rate_max: li.rate_max,
    line_total_min: li.line_total_min,
    line_total_max: li.line_total_max,
  }));

  const milestonesJson = computed.milestones.map((m) => ({
    title: m.title,
    percentage: m.percentage,
    amount_min: m.amount_min,
    amount_max: m.amount_max,
  }));

  const { error: updateError } = await supabase
    .from('estimates')
    .update({
      line_items: lineItemsJson,
      milestones: milestonesJson,
      total_min: computed.totalMin,
      total_max: computed.totalMax,
    })
    .eq('tender_id', tenderId);

  if (updateError) {
    return { ok: false, error: 'Failed to save estimate updates' };
  }

  revalidatePath(`/client/tenders/${tenderId}/edit`);
  return { ok: true };
}

/**
 * Publish the tender.
 * Checks can_publish_tender, creates milestone rows, updates status.
 */
export async function publishTender(tenderId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: 'Not authenticated' };

  // 1. Fetch tender and estimate
  const { data: tender, error: tenderError } = await supabase
    .from('tenders')
    .select('client_id, status')
    .eq('id', tenderId)
    .single();

  if (tenderError || !tender) return { ok: false, error: 'Tender not found' };
  if (tender.client_id !== user.id) return { ok: false, error: 'Not your tender' };
  if (tender.status !== 'draft') return { ok: false, error: 'Tender is already published' };

  // 2. Check if it can be published (has an estimate with line items)
  const { data: canPublish, error: fnError } = await supabase.rpc('can_publish_tender', {
    tid: tenderId,
  });

  if (fnError || !canPublish) {
    return { ok: false, error: 'Cannot publish without a valid estimate' };
  }

  const { data: estimate } = await supabase
    .from('estimates')
    .select('milestones')
    .eq('tender_id', tenderId)
    .single();

  if (!estimate || !estimate.milestones) {
    return { ok: false, error: 'Estimate milestones not found' };
  }

  // Check milestones sum to 100
  const ms = estimate.milestones as { title: string; percentage: number; amount_max: number }[];
  const sum = ms.reduce((acc, m) => acc + m.percentage, 0);
  if (Math.abs(sum - 100) > 0.01) {
    return { ok: false, error: 'Milestones must sum to 100%' };
  }

  // 3. Create milestones in the milestones table
  // Use amount_max as the authoritative amount per the Week 3 spec "pick one and document it"
  const milestoneRows = ms.map((m, i) => ({
    tender_id: tenderId,
    seq: i + 1,
    title: m.title,
    percentage: m.percentage,
    amount: m.amount_max, // Picked amount_max as the baseline amount
    status: 'pending',
  }));

  const { error: msError } = await supabase.from('milestones').insert(milestoneRows);
  if (msError) {
    return { ok: false, error: 'Failed to lock milestones' };
  }

  // 4. Update tender status
  const { error: updateError } = await supabase
    .from('tenders')
    .update({ status: 'published' })
    .eq('id', tenderId)
    .eq('status', 'draft');

  if (updateError) {
    // Ideally we should rollback milestones if this fails, but for a prototype this is acceptable.
    return { ok: false, error: 'Failed to publish tender' };
  }

  // 5. Revalidate and redirect
  revalidatePath('/client/tenders');
  revalidatePath(`/client/tenders/${tenderId}`);
  revalidatePath('/contractor');
  
  redirect(`/client/tenders/${tenderId}`);
}
