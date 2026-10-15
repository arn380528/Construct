import { createClient } from '@/lib/supabase/server';
import { TenderFeedCard } from '@/components/tender/TenderFeedCard';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { Search } from 'lucide-react';
import Link from 'next/link';

export const metadata = {
  title: 'Tender Feed',
};

interface ReviewRating {
  rating: number;
}

interface ClientProfileWithReviews {
  reviews_received?: ReviewRating[];
}

export default async function ContractorTendersFeedPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const params = await searchParams;
  const cityFilter = typeof params.city === 'string' ? params.city : '';

  let query = supabase
    .from('tenders')
    .select(`
      id,
      title,
      city,
      area,
      budget_min,
      budget_max,
      desired_start,
      photos,
      created_at,
      categories(id, name, icon),
      bids(id, contractor_id),
      client:profiles!tenders_client_id_fkey(
        reviews_received:reviews!reviews_reviewee_id_fkey(rating)
      )
    `)
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (cityFilter) {
    query = query.ilike('city', `%${cityFilter}%`);
  }

  const { data: tenders, error } = await query;

  if (error) {
    console.error('Error fetching tender feed:', error.message);
  }

  const count = tenders?.length || 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <PageHeader
        title="Tender Feed"
        description={`${count} verified construction project${count === 1 ? '' : 's'} open for bidding.`}
      />

      {/* Filter Bar */}
      <div className="flex gap-3 items-center bg-card p-2 rounded-xl border border-border">
        <form className="flex-1 flex gap-2" action="/contractor/tenders">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              name="city"
              placeholder="Search by city (e.g. Mumbai, Pune)..."
              defaultValue={cityFilter}
              className="pl-9 h-9"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="h-9 px-4">
            Search
          </Button>
          {cityFilter && (
            <Link
              href="/contractor/tenders"
              className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'h-9 text-xs' })}
            >
              Clear
            </Link>
          )}
        </form>
      </div>

      {/* Feed list */}
      <div className="space-y-3.5">
        {!tenders || tenders.length === 0 ? (
          <EmptyState
            icon={Search}
            title={cityFilter ? `No projects found in "${cityFilter}"` : 'No open tenders'}
            description="There are currently no published tenders matching your search. Check back soon for new project postings."
            action={
              cityFilter ? (
                <Link
                  href="/contractor/tenders"
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  Clear search filter
                </Link>
              ) : undefined
            }
          />
        ) : (
          tenders.map((tender) => {
            const cat = tender.categories as unknown as { id: string; name: string; icon: string | null } | null;
            const bids = (tender.bids || []) as Array<{ id: string; contractor_id: string }>;
            const myBid = bids.find((b) => b.contractor_id === user.id);
            const client = tender.client as unknown as ClientProfileWithReviews | null;
            const reviewsReceived = client?.reviews_received || [];
            const reviewCount = reviewsReceived.length;
            const avgRating =
              reviewCount > 0
                ? reviewsReceived.reduce((sum, r) => sum + r.rating, 0) / reviewCount
                : null;

            return (
              <TenderFeedCard
                key={tender.id}
                id={tender.id}
                title={tender.title || ''}
                categoryName={cat?.name || 'Unknown'}
                categoryIcon={cat?.icon || null}
                city={tender.city}
                area={tender.area}
                budgetMin={tender.budget_min}
                budgetMax={tender.budget_max}
                desiredStart={tender.desired_start}
                photoCount={tender.photos?.length || 0}
                bidCount={bids.length}
                hasMyBid={!!myBid}
                createdAt={tender.created_at}
                clientRating={avgRating}
                clientReviewCount={reviewCount}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
