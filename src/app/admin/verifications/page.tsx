import { createClient } from '@/lib/supabase/server';
import { VerificationQueueTable } from '@/components/admin/VerificationQueueTable';
import { PageHeader } from '@/components/ui/page-header';

export const metadata = { title: 'Verifications - Admin' };

export default async function AdminVerificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ contractor?: string }>;
}) {
  const { contractor } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from('credentials')
    .select('*, profiles(full_name, city)')
    .order('created_at', { ascending: true });

  if (contractor) {
    query = query.eq('contractor_id', contractor);
  }

  const { data: credentials } = await query;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contractor Verifications"
        description="Review contractor licenses, liability insurance, and government IDs to assign verified badges."
      />

      <VerificationQueueTable credentials={credentials || []} />
    </div>
  );
}
