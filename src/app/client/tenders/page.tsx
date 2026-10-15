import { createClient } from '@/lib/supabase/server';
import { TenderCard } from '@/components/tender/TenderCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buttonVariants } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { FilePlus, FileText } from 'lucide-react';
import type { TenderStatus } from '@/types/database';

export const metadata = {
  title: 'My Tenders',
};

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
  const count = tenders?.length || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Tenders"
        description={`${count} project${count === 1 ? '' : 's'} managed on Construct.`}
        actions={
          <Link
            href="/client/tenders/new"
            className={cn(buttonVariants({ size: 'sm', className: 'gap-1.5' }))}
          >
            <FilePlus className="h-4 w-4" />
            <span>New Tender</span>
          </Link>
        }
      />

      {/* Status filter tabs */}
      <Tabs defaultValue={statusFilter || 'all'}>
        <TabsList className="flex-wrap h-auto gap-1 p-1 bg-muted/60">
          {STATUS_FILTERS.map((filter) => (
            <Link key={filter.value} href={`/client/tenders?status=${filter.value}`}>
              <TabsTrigger value={filter.value} className="text-xs px-3 py-1">
                {filter.label}
              </TabsTrigger>
            </Link>
          ))}
        </TabsList>
      </Tabs>

      {/* Tender list */}
      {!tenders || tenders.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={statusFilter && statusFilter !== 'all' ? `No ${statusFilter.replace('_', ' ')} tenders` : 'No tenders yet'}
          description="Create your first construction project tender to get instant AI cost estimates and verified contractor bids."
          action={
            <Link
              href="/client/tenders/new"
              className={cn(buttonVariants({ size: 'sm' }))}
            >
              Create your first tender &rarr;
            </Link>
          }
        />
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
