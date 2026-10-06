import { createClient } from '@/lib/supabase/server';
import { UsersTable } from '@/components/admin/UsersTable';

export const metadata = { title: 'Users - Admin' };

export default async function AdminUsersPage() {
  const supabase = await createClient();

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, role, city, is_verified, created_at')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <p className="text-muted-foreground">Manage all registered clients and contractors.</p>
      </div>

      <UsersTable users={profiles || []} />
    </div>
  );
}
