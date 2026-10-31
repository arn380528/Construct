import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { TenderFeedCard } from '@/components/tender/TenderFeedCard';
import { BidStatusBadge } from '@/components/tender/BidStatusBadge';
import { TenderStatusBadge } from '@/components/tender/TenderStatusBadge';
import { getCategoryIcon } from '@/lib/constants/category-icons';
import { formatINR } from '@/lib/constants/format';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import {
  Search,
  Wallet,
  Gavel,
  Briefcase,
  ArrowRight,
  MessageSquare,
  FileCheck,
} from 'lucide-react';
import type { TenderStatus, BidStatus } from '@/types/database';

export const metadata = {
  title: 'Contractor Dashboard',
};

interface ReviewRating {
  rating: number;
}

interface ClientProfileWithReviews {
  reviews_received?: ReviewRating[];
}

interface BidTenderCategory {
  name: string;
  icon: string | null;
}

interface BidTender {
  id: string;
  title: string;
  city: string | null;
  area: string | null;
  status: TenderStatus;
  created_at: string;
  categories: BidTenderCategory | null;
}

function getBidTender(rawTender: unknown): BidTender | null {
  if (!rawTender) return null;
  const t = Array.isArray(rawTender) ? rawTender[0] : (rawTender as Record<string, unknown>);
  if (!t) return null;
  const cat = Array.isArray(t.categories) ? t.categories[0] : t.categories;
  return {
    id: (t.id as string) || '',
    title: (t.title as string) || '',
    city: (t.city as string | null) || null,
    area: (t.area as string | null) || null,
    status: (t.status as TenderStatus) || 'awarded',
    created_at: (t.created_at as string) || '',
    categories: (cat as BidTenderCategory | null) || null,
  };
}

export default async function ContractorDashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // 1. Fetch Open/Available Tenders (New Tenders looking for bids)
  const { data: openTendersData } = await supabase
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
      status,
      categories(id, name, icon),
      bids:bids!bids_tender_id_fkey(id, contractor_id),
      client:profiles!tenders_client_id_fkey(
        reviews_received:reviews!reviews_reviewee_id_fkey(rating)
      )
    `)
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  // 2. Fetch Contractor's Bids and associated Tenders (Old & Active projects)
  const { data: myBidsData } = await supabase
    .from('bids')
    .select(`
      id,
      price,
      timeline_days,
      status,
      created_at,
      tender_id,
      tender:tenders!bids_tender_id_fkey(
        id,
        title,
        city,
        area,
        status,
        created_at,
        categories(name, icon)
      )
    `)
    .eq('contractor_id', user.id)
    .order('created_at', { ascending: false });

  // 3. Fetch Wallet Balance
  const { data: wallet } = await supabase
    .from('wallets')
    .select('id')
    .eq('user_id', user.id)
    .single();

  let balance = 0;
  if (wallet?.id) {
    const { data: balanceData } = await supabase
      .from('wallet_balances')
      .select('balance')
      .eq('wallet_id', wallet.id)
      .single();
    balance = parseFloat(balanceData?.balance || '0');
  }

  const openTenders = openTendersData || [];
  const myBids = myBidsData || [];

  // Filter awarded / active projects (old tenders won by this contractor)
  const awardedProjects = myBids.filter((b) => {
    const t = getBidTender(b.tender);
    return (
      b.status === 'accepted' ||
      (t && ['awarded', 'in_progress', 'completed'].includes(t.status))
    );
  });

  // Active proposals waiting for client decision
  const activeBids = myBids.filter((b) => b.status === 'submitted');

  const stats = [
    {
      label: 'Available Tenders',
      value: openTenders.length.toString(),
      subtext: 'Open for bidding',
      icon: Search,
      href: '/contractor/tenders',
      color: 'text-primary',
    },
    {
      label: 'Active Bids',
      value: activeBids.length.toString(),
      subtext: 'Proposals submitted',
      icon: Gavel,
      href: '/contractor/bids',
      color: 'text-blue-500',
    },
    {
      label: 'Awarded Projects',
      value: awardedProjects.length.toString(),
      subtext: 'Active & completed',
      icon: Briefcase,
      color: 'text-emerald-500',
    },
    {
      label: 'Wallet Balance',
      value: formatINR(balance),
      subtext: 'Earned ledger balance',
      icon: Wallet,
      href: '/contractor/wallet',
      color: 'text-amber-500',
    },
  ];

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Contractor Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Overview of new construction tenders, your submitted proposals, and active awarded projects.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/contractor/tenders"
            className={cn(buttonVariants(), 'gap-1.5')}
          >
            <Search className="h-4 w-4" />
            <span>Browse Tender Feed</span>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const CardWrapper = stat.href ? Link : 'div';
          return (
            <CardWrapper
              key={stat.label}
              href={stat.href || ''}
              className={stat.href ? 'block transition-all hover:border-primary/50' : ''}
            >
              <Card className="h-full">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {stat.label}
                  </CardTitle>
                  <div className={cn('p-2 rounded-lg bg-muted/50', stat.color)}>
                    <Icon className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                  <p className="text-xs text-muted-foreground mt-1">{stat.subtext}</p>
                </CardContent>
              </Card>
            </CardWrapper>
          );
        })}
      </div>

      {/* SECTION 1: New / Available Tenders Open for Bidding */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <Search className="h-5 w-5 text-primary" />
              <span>Available Tenders (Open for Bids)</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              New client projects looking for verified contractor estimates.
            </p>
          </div>
          <Link
            href="/contractor/tenders"
            className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
          >
            <span>View all tenders</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {openTenders.length === 0 ? (
          <Card className="p-8 text-center border-dashed">
            <Search className="h-8 w-8 mx-auto text-muted-foreground/60 mb-2" />
            <h3 className="font-semibold text-sm">No open tenders right now</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              There are currently no published tenders open for bidding. Check back soon for new project postings.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {openTenders.slice(0, 4).map((tender) => {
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
                  title={tender.title || 'Untitled Project'}
                  categoryName={cat?.name || 'General Construction'}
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
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: My Awarded & Active Projects (Old & In-Progress Tenders) */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-emerald-500" />
              <span>My Awarded Projects (Active & Old)</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Projects where your bid was awarded or accepted by the client.
            </p>
          </div>
          {awardedProjects.length > 0 && (
            <Link
              href="/contractor/bids"
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>View bid history</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {awardedProjects.length === 0 ? (
          <Card className="p-8 text-center border-dashed">
            <Briefcase className="h-8 w-8 mx-auto text-muted-foreground/60 mb-2" />
            <h3 className="font-semibold text-sm">No awarded projects yet</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Once a client accepts your bid proposal, the awarded tender agreement and milestones will appear here.
            </p>
            <div className="mt-4">
              <Link
                href="/contractor/tenders"
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'text-xs')}
              >
                Find tenders to bid on
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid gap-3">
            {awardedProjects.map((bid) => {
              const tender = getBidTender(bid.tender);
              const cat = tender?.categories;
              const CategoryIcon = getCategoryIcon(cat?.icon || null);
              const tenderStatus = (tender?.status || 'awarded') as TenderStatus;

              return (
                <Card key={bid.id} className="p-4 hover:border-emerald-500/40 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <TenderStatusBadge status={tenderStatus} className="text-[11px]" />
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CategoryIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span>{cat?.name || 'Construction'}</span>
                        </span>
                        {tender?.city && (
                          <>
                            <span className="text-xs text-muted-foreground">•</span>
                            <span className="text-xs text-muted-foreground">{tender.city}</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-semibold text-base text-foreground truncate">
                        {tender?.title || 'Awarded Construction Project'}
                      </h3>

                      <div className="flex items-center gap-4 text-xs text-muted-foreground pt-0.5">
                        <span className="font-medium text-foreground">
                          Agreed Bid: {formatINR(bid.price)}
                        </span>
                        <span>•</span>
                        <span>Timeline: {bid.timeline_days} days</span>
                        {tender?.created_at && (
                          <>
                            <span>•</span>
                            <span>{formatDistanceToNow(new Date(tender.created_at), { addSuffix: true })}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/contractor/tenders/${bid.tender_id}/chat`}
                        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 text-xs gap-1.5')}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Chat</span>
                      </Link>
                      <Link
                        href={`/contractor/tenders/${bid.tender_id}/agreement`}
                        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 text-xs gap-1.5')}
                      >
                        <FileCheck className="h-3.5 w-3.5" />
                        <span>Agreement</span>
                      </Link>
                      <Link
                        href={`/contractor/tenders/${bid.tender_id}`}
                        className={cn(buttonVariants({ size: 'sm' }), 'h-8 text-xs gap-1')}
                      >
                        <span>Details</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 3: My Recent Submitted Bids */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <Gavel className="h-5 w-5 text-blue-500" />
              <span>My Recent Bids</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Track the status of your tender proposals and quotes.
            </p>
          </div>
          <Link
            href="/contractor/bids"
            className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
          >
            <span>View all bids ({myBids.length})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {myBids.length === 0 ? (
          <Card className="p-8 text-center border-dashed">
            <Gavel className="h-8 w-8 mx-auto text-muted-foreground/60 mb-2" />
            <h3 className="font-semibold text-sm">No bids placed yet</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Find projects in the tender feed and submit itemized milestone quotes.
            </p>
          </Card>
        ) : (
          <div className="grid gap-2.5">
            {myBids.slice(0, 5).map((bid) => {
              const tender = getBidTender(bid.tender);
              const cat = tender?.categories;
              const CategoryIcon = getCategoryIcon(cat?.icon || null);

              return (
                <Link
                  key={bid.id}
                  href={`/contractor/tenders/${bid.tender_id}`}
                  className="block group"
                >
                  <Card className="p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <BidStatusBadge status={bid.status as BidStatus} className="text-[10px]" />
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <CategoryIcon className="h-3 w-3 text-primary shrink-0" />
                            <span>{cat?.name || 'General Construction'}</span>
                          </span>
                          {tender?.city && (
                            <>
                              <span className="text-xs text-muted-foreground">•</span>
                              <span className="text-xs text-muted-foreground">{tender.city}</span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                          {tender?.title || 'Tender Proposal'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 text-xs shrink-0">
                        <div className="text-right">
                          <p className="font-bold text-foreground text-sm">{formatINR(bid.price)}</p>
                          <p className="text-muted-foreground text-[11px]">{bid.timeline_days} days</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
