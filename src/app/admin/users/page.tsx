import { createClient } from '@/lib/supabase/server';
import { UsersTable } from '@/components/admin/UsersTable';
import { PageHeader } from '@/components/ui/page-header';

export const metadata = { title: 'Users - Admin' };

export default async function AdminUsersPage() {
  const supabase = await createClient();

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, role, city, is_verified, created_at')
    .order('created_at', { ascending: false });

  const count = profiles?.length || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description={`${count} registered client${count === 1 ? '' : 's'} and contractor profiles.`}
      />

      <UsersTable users={profiles || []} />
    </div>
  );
}
