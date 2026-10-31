import { createClient } from '@/lib/supabase/server';
import { BidStatusBadge } from '@/components/tender/BidStatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { getCategoryIcon } from '@/lib/constants/category-icons';
import { formatINR } from '@/lib/constants/format';
import { IndianRupee, Clock, Gavel } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import type { BidStatus } from '@/types/database';

export const metadata = {
  title: 'My Bids',
};

interface TenderCategory {
  name: string;
  icon: string | null;
}

interface BidTender {
  title: string;
  city: string | null;
  categories: TenderCategory | null;
}

export default async function ContractorMyBidsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: bids, error } = await supabase
    .from('bids')
    .select(`
      id,
      price,
      timeline_days,
      status,
      created_at,
      tender_id,
      tenders:tenders!bids_tender_id_fkey(title, city, categories(name, icon))
    `)
    .eq('contractor_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching contractor bids:', error.message);
  }

  const count = bids?.length || 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <PageHeader
        title="My Bids"
        description={`${count} submitted proposal${count === 1 ? '' : 's'} on active construction tenders.`}
      />

      <div className="space-y-3.5">
        {!bids || bids.length === 0 ? (
          <EmptyState
            icon={Gavel}
            title="No bids submitted yet"
            description="Explore open tenders in your work category and submit competitive milestone proposals."
            action={
              <Link
                href="/contractor/tenders"
                className="inline-flex items-center text-sm font-medium text-accent hover:underline"
              >
                Browse open tenders &rarr;
              </Link>
            }
          />
        ) : (
          bids.map((bid) => {
            const tender = bid.tenders as unknown as BidTender | null;
            const cat = tender?.categories;
            const CategoryIcon = getCategoryIcon(cat?.icon || null);
            const timeAgo = formatDistanceToNow(new Date(bid.created_at), { addSuffix: true });

            return (
              <Link key={bid.id} href={`/contractor/tenders/${bid.tender_id}`} className="block group">
                <Card className="transition-colors hover:border-accent/40 hover:bg-muted/10">
                  <CardContent className="p-5">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      {/* Left: Tender Info */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <CategoryIcon className="h-3.5 w-3.5 text-accent shrink-0" />
                            <span>{cat?.name || 'General Construction'}</span>
                          </span>
                          {tender?.city && (
                            <>
                              <span className="text-xs text-muted-foreground">•</span>
                              <span className="text-xs text-muted-foreground">{tender.city}</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-base sm:text-lg font-semibold text-foreground group-hover:text-accent transition-colors line-clamp-1">
                          {tender?.title || 'Untitled Tender'}
                        </h3>
                      </div>

                      {/* Right: Bid Details */}
                      <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-2 shrink-0">
                        <BidStatusBadge status={bid.status as BidStatus} />
                        <span className="text-xs text-muted-foreground tabular-nums">{timeAgo}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-xs text-foreground mt-4 pt-3.5 border-t border-border">
                      <span className="flex items-center gap-1 font-semibold tabular-nums text-foreground">
                        <IndianRupee className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {formatINR(bid.price)}
                      </span>
                      <span className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {bid.timeline_days} day{bid.timeline_days === 1 ? '' : 's'} timeline
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
