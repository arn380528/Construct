import { createClient } from '@/lib/supabase/server';
import { DisputesTable } from '@/components/admin/DisputesTable';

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
    .not('disputed', 'is', null) // We actually just want where disputed = true OR it was resolved (has resolved_at).
    .or('disputed.eq.true,dispute_resolved_at.not.is.null')
    .order('dispute_raised_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Disputes</h1>
        <p className="text-muted-foreground">Manage and resolve flagged milestones.</p>
      </div>

      <DisputesTable disputes={disputes || []} />
    </div>
  );
}
