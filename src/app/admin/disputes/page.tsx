import { createClient } from '@/lib/supabase/server';
import { DisputesTable } from '@/components/admin/DisputesTable';
import { PageHeader } from '@/components/ui/page-header';

export const metadata = { title: 'Disputes - Admin' };

export default async function AdminDisputesPage() {
  const supabase = await createClient();

  const { data: disputes } = await supabase
    .from('milestones')
    .select(`
      *,
      tenders ( title ),
      raised_by_profile:profiles!milestones_dispute_raised_by_fkey(full_name),
      resolved_by_profile:profiles!milestones_dispute_resolved_by_fkey(full_name)
    `)
    .or('disputed.eq.true,dispute_resolved_at.not.is.null')
    .order('dispute_raised_at', { ascending: false });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dispute Queue"
        description="Arbitrate and resolve contested milestone deliverables between clients and contractors."
      />

      <DisputesTable disputes={disputes || []} />
    </div>
  );
}
