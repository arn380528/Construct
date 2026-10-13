'use server';

import { createClient } from '@/lib/supabase/server';
import { generateAgreementPDF } from './render-agreement-pdf';
import { revalidatePath } from 'next/cache';

export async function saveAgreementEdit(agreementId: string, workTerms: string, financeTerms: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('edit_agreement', {
    p_agreement_id: agreementId,
    p_work_terms: workTerms,
    p_finance_terms: financeTerms,
  });

  if (error) {
    console.error('Failed to edit agreement:', error);
    return { ok: false, error: error.message };
  }

  revalidatePath('/client/tenders/[id]/agreement', 'page');
  revalidatePath('/contractor/tenders/[id]/agreement', 'page');
  return { ok: true };
}

export async function acceptAgreement(agreementId: string, fullName: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('accept_agreement', {
    p_agreement_id: agreementId,
    p_full_name: fullName,
  });

  if (error) {
    console.error('Failed to accept agreement:', error);
    return { ok: false, error: error.message };
  }

  // Check if it became active to trigger PDF generation
  const { data: agreement } = await supabase
    .from('agreements')
    .select('status')
    .eq('id', agreementId)
    .single();

  if (agreement && agreement.status === 'active') {
    const pdfPath = await generateAgreementPDF(agreementId);
    if (pdfPath) {
      const { createClient: createAdminClient } = await import('@supabase/supabase-js');
      const admin = createAdminClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { auth: { autoRefreshToken: false, persistSession: false } }
      );
      await admin
        .from('agreements')
        .update({ pdf_path: pdfPath })
        .eq('id', agreementId);
    }
  }

  revalidatePath('/client/tenders/[id]/agreement', 'page');
  revalidatePath('/contractor/tenders/[id]/agreement', 'page');
  return { ok: true };
}
