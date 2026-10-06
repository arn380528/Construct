'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function uploadCredential(type: 'id_proof' | 'license' | 'insurance', filePath: string) {
  const supabase = await createClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();

  if (authError || !userData?.user) {
    return { ok: false, error: 'Not authenticated' };
  }

  const { error } = await supabase
    .from('credentials')
    .insert({
      contractor_id: userData.user.id,
      type,
      file_path: filePath,
      status: 'pending'
    });

  if (error) {
    console.error('Error uploading credential:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/contractor/verification');
  return { ok: true };
}

export async function reviewCredential(credentialId: string, approve: boolean, rejectionReason?: string) {
  const supabase = await createClient();
  
  const { error } = await supabase.rpc('review_credential', {
    p_credential_id: credentialId,
    p_approve: approve,
    p_rejection_reason: rejectionReason || null
  });

  if (error) {
    console.error('Error reviewing credential:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/admin/verifications');
  revalidatePath('/admin/users');
  return { ok: true };
}
