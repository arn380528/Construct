'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function addFunds(amount: number) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('add_funds', {
    p_amount: amount,
  });

  if (error) {
    console.error('Failed to add funds:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/client/wallet');
  revalidatePath('/contractor/wallet');
  return { ok: true };
}

export async function fundMilestone(milestoneId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('fund_milestone', {
    p_milestone_id: milestoneId,
  });

  if (error) {
    console.error('Failed to fund milestone:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/client/tenders/[id]', 'page');
  revalidatePath('/contractor/tenders/[id]', 'page');
  return { ok: true };
}

export async function submitMilestoneProof(milestoneId: string, proofPaths: string[]) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('submit_milestone_proof', {
    p_milestone_id: milestoneId,
    p_proof_paths: proofPaths,
  });

  if (error) {
    console.error('Failed to submit milestone proof:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/client/tenders/[id]', 'page');
  revalidatePath('/contractor/tenders/[id]', 'page');
  return { ok: true };
}

export async function approveMilestone(milestoneId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('approve_milestone', {
    p_milestone_id: milestoneId,
  });

  if (error) {
    console.error('Failed to approve milestone:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/client/tenders/[id]', 'page');
  revalidatePath('/contractor/tenders/[id]', 'page');
  return { ok: true };
}

export async function rejectMilestone(milestoneId: string, reason: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('reject_milestone', {
    p_milestone_id: milestoneId,
    p_reason: reason,
  });

  if (error) {
    console.error('Failed to reject milestone:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/client/tenders/[id]', 'page');
  revalidatePath('/contractor/tenders/[id]', 'page');
  return { ok: true };
}
