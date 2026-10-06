import { createClient } from '@/lib/supabase/server';
import { VerificationQueueTable } from '@/components/admin/VerificationQueueTable';

export const metadata = { title: 'Verifications - Admin' };

export default async function AdminVerificationsPage({
  searchParams
}: {
  searchParams: { contractor?: string }
}) {
  const supabase = await createClient();

  let query = supabase
    .from('credentials')
    .select('*, profiles(full_name, city)')
    .order('created_at', { ascending: true });

  if (searchParams.contractor) {
    query = query.eq('contractor_id', searchParams.contractor);
  }

  const { data: credentials } = await query;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Verification Queue</h1>
        <p className="text-muted-foreground">Review contractor credentials to verify their profiles.</p>
      </div>

      <VerificationQueueTable credentials={credentials || []} />
    </div>
  );
}
