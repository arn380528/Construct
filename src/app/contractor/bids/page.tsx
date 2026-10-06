import { createClient } from '@/lib/supabase/server';
import { BidStatusBadge } from '@/components/tender/BidStatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { IndianRupee, Clock, Search } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import type { BidStatus } from '@/types/database';

export default async function ContractorMyBidsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  // 1. Fetch contractor bids
  const { data: bids, error } = await supabase
    .from('bids')
    .select(`
      id,
      price,
      timeline_days,
      status,
      created_at,
      tender_id,
      tenders(title, city, categories(name, icon))
    `)
    .eq('contractor_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching contractor bids:', error.message);
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Bids</h1>
        <p className="text-muted-foreground mt-1">Track and manage your submitted bids.</p>
      </div>

      <div className="space-y-4">
        {!bids || bids.length === 0 ? (
          <div className="text-center py-12 border rounded-lg bg-muted/20 border-dashed">
            <Search className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">You haven&apos;t submitted any bids yet.</p>
            <Link href="/contractor/tenders" className="text-primary hover:underline text-sm mt-2 inline-block">
              Browse open tenders
            </Link>
          </div>
        ) : (
          bids.map((bid) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const tender = bid.tenders as any;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const cat = tender?.categories as any;
            const timeAgo = formatDistanceToNow(new Date(bid.created_at), { addSuffix: true });
            
            return (
              <Link key={bid.id} href={`/contractor/tenders/${bid.tender_id}`} className="block group">
                <Card className="hover:border-primary/50 transition-colors">
                  <CardContent className="p-5">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      {/* Left: Tender Info */}
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-sm font-medium text-muted-foreground">
                            {cat?.icon} {cat?.name || 'Unknown'}
                          </span>
                          <span className="text-xs text-muted-foreground px-2">•</span>
                          <span className="text-xs text-muted-foreground">{tender?.city || 'Anywhere'}</span>
                        </div>
                        <h3 className="text-lg font-semibold group-hover:text-primary transition-colors">
                          {tender?.title || 'Untitled Tender'}
                        </h3>
                      </div>
                      
                      {/* Right: Bid Details */}
                      <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-4">
                        <BidStatusBadge status={bid.status as BidStatus} />
                        <span className="text-xs text-muted-foreground">{timeAgo}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-foreground mt-4 pt-4 border-t">
                      <span className="flex items-center gap-1.5 font-medium">
                        <IndianRupee className="h-4 w-4 text-muted-foreground shrink-0" />
                        {bid.price.toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                        {bid.timeline_days} days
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
