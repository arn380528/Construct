import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { FileText, HandCoins, CheckCircle, FilePlus } from 'lucide-react';
import Link from 'next/link';

export default async function ClientDashboard() {
  const supabase = await createClient();

  // Fetch real tender counts
  const { data: tenders } = await supabase
    .from('tenders')
    .select('status');

  const allTenders = tenders || [];
  const draftCount = allTenders.filter((t) => t.status === 'draft').length;
  const publishedCount = allTenders.filter((t) => t.status === 'published').length;
  const activeCount = allTenders.filter((t) => t.status === 'awarded' || t.status === 'in_progress').length;
  const completedCount = allTenders.filter((t) => t.status === 'completed').length;

  const stats = [
    { label: 'Drafts', value: draftCount.toString(), icon: FileText },
    { label: 'Published', value: publishedCount.toString(), icon: HandCoins },
    { label: 'Active (Awarded / In Progress)', value: activeCount.toString(), icon: FileText },
    { label: 'Completed', value: completedCount.toString(), icon: CheckCircle },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Client Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome to Construct. Create a tender to get started.
          </p>
        </div>
        <Link
          href="/client/tenders/new"
          className={cn(buttonVariants())}
        >
          <FilePlus className="h-4 w-4 mr-1" />
          New Tender
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
    </div>
  );
}
