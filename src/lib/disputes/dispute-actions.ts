'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function raiseDispute(milestoneId: string, reason: string) {
  if (typeof reason !== 'string' || !reason.trim()) {
    return { ok: false, error: 'A dispute reason is required' };
  }
  if (reason.length > 2000) {
    return { ok: false, error: 'Reason must be at most 2000 characters' };
  }

  const supabase = await createClient();

  const { error } = await supabase.rpc('raise_dispute', {
    p_milestone_id: milestoneId,
    p_reason: reason.trim()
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
  if (typeof resolution !== 'string' || !resolution.trim()) {
    return { ok: false, error: 'A resolution note is required' };
  }
  if (resolution.length > 2000) {
    return { ok: false, error: 'Resolution note must be at most 2000 characters' };
  }

  const supabase = await createClient();

  const { error } = await supabase.rpc('resolve_dispute', {
    p_milestone_id: milestoneId,
    p_resolution: resolution.trim()
  });

  if (error) {
    console.error('Error resolving dispute:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/admin/disputes');
  return { ok: true };
}
