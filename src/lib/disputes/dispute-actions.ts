'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function raiseDispute(milestoneId: string, reason: string) {
  const supabase = await createClient();

  const { error } = await supabase.rpc('raise_dispute', {
    p_milestone_id: milestoneId,
    p_reason: reason
  });

  if (error) {
    console.error('Error raising dispute:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/client/tenders');
  revalidatePath('/contractor/tenders');
  return { ok: true };
}

export async function resolveDispute(milestoneId: string, resolution: string) {
  const supabase = await createClient();

  const { error } = await supabase.rpc('resolve_dispute', {
    p_milestone_id: milestoneId,
    p_resolution: resolution
  });

  if (error) {
    console.error('Error resolving dispute:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/admin/disputes');
  return { ok: true };
}
