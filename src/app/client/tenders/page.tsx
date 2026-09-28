import { createClient } from '@/lib/supabase/server';
import { TenderCard } from '@/components/tender/TenderCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { FilePlus } from 'lucide-react';
import type { TenderStatus } from '@/types/database';

const STATUS_FILTERS: Array<{ label: string; value: string }> = [
  { label: 'All', value: 'all' },
  { label: 'Draft', value: 'draft' },
  { label: 'Published', value: 'published' },
  { label: 'Awarded', value: 'awarded' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
];

export default async function MyTendersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status: statusFilter } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from('tenders')
    .select('*, categories(name)')
    .order('updated_at', { ascending: false });

  if (statusFilter && statusFilter !== 'all') {
    query = query.eq('status', statusFilter);
  }

  const { data: tenders } = await query;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Tenders</h1>
          <p className="text-muted-foreground">
            {(tenders?.length || 0)} tender(s)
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

      {/* Status filter tabs */}
      <Tabs defaultValue={statusFilter || 'all'}>
        <TabsList className="flex-wrap h-auto gap-1">
          {STATUS_FILTERS.map((filter) => (
            <Link key={filter.value} href={`/client/tenders?status=${filter.value}`}>
              <TabsTrigger value={filter.value} className="text-xs">
                {filter.label}
              </TabsTrigger>
            </Link>
          ))}
        </TabsList>
      </Tabs>

      {/* Tender list */}
      {(!tenders || tenders.length === 0) ? (
        <div className="text-center py-16 space-y-3">
          <p className="text-muted-foreground">No tenders yet.</p>
          <Link
            href="/client/tenders/new"
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            Create your first tender
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {tenders.map((tender) => {
            const category = tender.categories as unknown as { name: string } | null;
            return (
              <TenderCard
                key={tender.id}
                id={tender.id}
                title={tender.title}
                categoryName={category?.name || 'Unknown'}
                city={tender.city}
                status={tender.status as TenderStatus}
                budgetMin={tender.budget_min}
                budgetMax={tender.budget_max}
                photoCount={tender.photos?.length || 0}
                createdAt={tender.created_at}
                updatedAt={tender.updated_at}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
