import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, ShieldCheck, AlertTriangle } from 'lucide-react';

export default async function AdminDashboard() {
  const supabase = await createClient();

  // Fetch all users for the admin table
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, role, city, is_verified, created_at')
    .order('created_at', { ascending: false });

  const users = profiles || [];
  const totalUsers = users.length;
  const verifiedContractors = users.filter(
    (u) => u.role === 'contractor' && u.is_verified
  ).length;
  const pendingVerifications = users.filter(
    (u) => u.role === 'contractor' && !u.is_verified
  ).length;

  const stats = [
    { label: 'Total Users', value: totalUsers.toString(), icon: Users },
    { label: 'Verified Contractors', value: verifiedContractors.toString(), icon: ShieldCheck },
    { label: 'Pending Verifications', value: pendingVerifications.toString(), icon: AlertTriangle },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          Manage users, verifications, and platform operations.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Users table */}
      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-2 font-medium">Name</th>
                  <th className="text-left py-3 px-2 font-medium">Role</th>
                  <th className="text-left py-3 px-2 font-medium">City</th>
                  <th className="text-left py-3 px-2 font-medium">Verified</th>
                  <th className="text-left py-3 px-2 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b last:border-0">
                    <td className="py-3 px-2">{user.full_name || '—'}</td>
                    <td className="py-3 px-2">
                      <Badge variant="secondary" className="capitalize">
                        {user.role}
                      </Badge>
                    </td>
                    <td className="py-3 px-2">{user.city || '—'}</td>
                    <td className="py-3 px-2">
                      {user.role === 'contractor' ? (
                        <Badge variant={user.is_verified ? 'default' : 'outline'}>
                          {user.is_verified ? 'Yes' : 'No'}
                        </Badge>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-2 text-muted-foreground">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">
                      No users yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
