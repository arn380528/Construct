import { createClient } from '@/lib/supabase/server';
import { TenderFeedCard } from '@/components/tender/TenderFeedCard';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import { Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';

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

  // Await search params for Next 15
  const params = await searchParams;
  const cityFilter = typeof params.city === 'string' ? params.city : '';
  
  // 1. Fetch published tenders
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

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tender Feed</h1>
          <p className="text-muted-foreground mt-1">
            Browse active jobs and submit bids.
          </p>
        </div>
      </div>

      {/* Simple filters */}
      <div className="flex gap-3 items-center bg-card p-2 rounded-lg border">
        <form className="flex-1 flex gap-2" action="/contractor/tenders">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              name="city" 
              placeholder="Filter by city..." 
              defaultValue={cityFilter}
              className="pl-9 bg-background" 
            />
          </div>
          <Button type="submit" variant="secondary">Filter</Button>
          {cityFilter && (
            <Link href="/contractor/tenders" className={buttonVariants({ variant: 'ghost' })}>
              Clear
            </Link>
          )}
        </form>
        <Button variant="outline" className="gap-2 shrink-0">
          <SlidersHorizontal className="h-4 w-4" /> More Filters
        </Button>
      </div>

      {/* Feed list */}
      <div className="space-y-4">
        {!tenders || tenders.length === 0 ? (
          <div className="text-center py-12 border rounded-lg bg-muted/20 border-dashed">
            <p className="text-muted-foreground">No open tenders found matching your criteria.</p>
          </div>
        ) : (
          tenders.map((tender) => {
            const cat = tender.categories as any;
            const bids = tender.bids as any[];
            const myBid = bids.find((b) => b.contractor_id === user.id);
            const client = tender.client as any;
            const reviewsReceived = client?.reviews_received || [];
            const reviewCount = reviewsReceived.length;
            const avgRating = reviewCount > 0 
              ? reviewsReceived.reduce((sum: number, r: any) => sum + r.rating, 0) / reviewCount 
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
