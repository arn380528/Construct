import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, ShieldCheck, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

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
  const { count: pendingVerificationsCount } = await supabase
    .from('credentials')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'pending');

  const { count: openDisputesCount } = await supabase
    .from('milestones')
    .select('*', { count: 'exact', head: true })
    .eq('disputed', true);

  const stats = [
    { label: 'Total Users', value: totalUsers.toString(), icon: Users, href: '/admin/users' },
    { label: 'Pending Verifications', value: (pendingVerificationsCount || 0).toString(), icon: ShieldCheck, href: '/admin/verifications' },
    { label: 'Open Disputes', value: (openDisputesCount || 0).toString(), icon: AlertTriangle, href: '/admin/disputes' },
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
            <Link key={stat.label} href={stat.href}>
              <Card className="hover:bg-muted/50 transition-colors">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Users table removed, as we have a dedicated /admin/users page now */}

    </div>
  );
}
