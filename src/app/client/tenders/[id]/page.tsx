import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { DetailsSummary } from '@/components/tender/DetailsSummary';
import { TenderStatusBadge } from '@/components/tender/TenderStatusBadge';
import { formatBudgetRange } from '@/lib/constants/format';
import { TENDER_PHOTOS_BUCKET } from '@/lib/storage/tender-photos';
import { DeleteDraftButton } from './DeleteDraftButton';
import { buttonVariants } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Calendar, IndianRupee, MessageSquare, Clock } from 'lucide-react';
import Link from 'next/link';
import type { FormSchema } from '@/lib/forms/schema-types';
import type { TenderStatus } from '@/types/database';
import { EstimateDisplay } from '@/components/tender/EstimateDisplay';
import { BidsPanel } from './BidsPanel';
import { MilestoneTimeline } from '@/components/milestones/MilestoneTimeline';

interface ContractorProfileJoin {
  full_name: string;
  company_name: string | null;
  city: string | null;
  is_verified?: boolean;
  reviews_received?: Array<{ rating: number }>;
}

interface BidWithContractor {
  id: string;
  price: number;
  timeline_days: number;
  note: string | null;
  proposed_milestones: Array<{ title: string; percentage: number }>;
  status: string;
  contractor: ContractorProfileJoin | null;
}

export default async function TenderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: tender, error } = await supabase
    .from('tenders')
    .select('*, categories(name, icon, form_schema)')
    .eq('id', id)
    .single();

  if (error || !tender) {
    notFound();
  }

  const { data: estimate } = await supabase
    .from('estimates')
    .select('*')
    .eq('tender_id', id)
    .single();

  let bids: BidWithContractor[] = [];
  if (tender.status === 'published' || tender.status === 'awarded') {
    const { data: bidsData } = await supabase
      .from('bids')
      .select(`
        id, price, timeline_days, note, proposed_milestones, status,
        contractor:profiles!bids_contractor_id_fkey(
          full_name, company_name, city, is_verified,
          reviews_received:reviews!reviews_reviewee_id_fkey(rating)
        )
      `)
      .eq('tender_id', id);
    if (bidsData) bids = bidsData as unknown as BidWithContractor[];
  }

  const category = tender.categories as unknown as {
    name: string;
    icon: string | null;
    form_schema: FormSchema;
  };

  // Generate signed URLs for photos
  const photoUrls: string[] = [];
  if (tender.photos && tender.photos.length > 0) {
    const { data: urls } = await supabase.storage
      .from(TENDER_PHOTOS_BUCKET)
      .createSignedUrls(tender.photos, 3600);
    if (urls) {
      for (const urlObj of urls) {
        if (urlObj.signedUrl) photoUrls.push(urlObj.signedUrl);
      }
    }
  }

  // Escrow / Milestones
  let milestones: any[] = [];
  let walletBalance = 0;
  let hasReviewed = false;
  const signedProofUrls: Record<string, string[]> = {};

  const { data: agreement } = await supabase
    .from('agreements')
    .select('status')
    .eq('tender_id', id)
    .maybeSingle();

  if (agreement?.status === 'active') {
    const { data: mData } = await supabase.from('milestones').select('*').eq('tender_id', id);
    if (mData) {
      milestones = mData;
      for (const m of milestones) {
        if (m.proof_paths && m.proof_paths.length > 0) {
          const { data: urls } = await supabase.storage.from('milestone-proofs').createSignedUrls(m.proof_paths, 3600);
          if (urls) {
            signedProofUrls[m.id] = urls.map((u) => u.signedUrl).filter(Boolean) as string[];
          }
        }
      }
    }

    const { data: userData } = await supabase.auth.getUser();
    if (userData?.user) {
      const { data: wData } = await supabase.from('wallets').select('id').eq('user_id', userData.user.id).single();
      if (wData) {
        const { data: bData } = await supabase.from('wallet_balances').select('balance').eq('wallet_id', wData.id).single();
        walletBalance = parseFloat(bData?.balance || '0');
      }

      const { data: rev } = await supabase.from('reviews').select('id').eq('tender_id', id).eq('reviewer_id', userData.user.id).maybeSingle();
      if (rev) hasReviewed = true;
    }
  }

  const isDraft = tender.status === 'draft';
  const displayTitle = tender.title?.trim() || 'Untitled draft';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title={displayTitle}
        description={category?.name || 'General Construction'}
        breadcrumb={
          <Link href="/client/tenders" className="hover:text-foreground transition-colors">
            &larr; Back to My Tenders
          </Link>
        }
        actions={<TenderStatusBadge status={tender.status as TenderStatus} />}
      />

      {/* Two Column Layout on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Details, Photos, Estimate, Milestones */}
        <div className="lg:col-span-7 space-y-6">
          {/* Description */}
          {tender.description && (
            <Card className="border border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Project Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                  {tender.description}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Work Details */}
          <Card className="border border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Scope & Specifications</CardTitle>
            </CardHeader>
            <CardContent>
              <DetailsSummary
                schema={category.form_schema}
                details={(tender.details || {}) as Record<string, unknown>}
              />
            </CardContent>
          </Card>

          {/* Photos */}
          {photoUrls.length > 0 && (
            <Card className="border border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Site Photos ({photoUrls.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {photoUrls.map((url, i) => (
                    <a
                      key={i}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="aspect-square rounded-lg overflow-hidden border border-border bg-muted block group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Site Photo ${i + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Estimate */}
          {estimate && estimate.line_items && (
            <div className="space-y-4 pt-2">
              <h2 className="text-base font-semibold text-foreground">AI Cost Estimation</h2>
              <EstimateDisplay estimate={estimate as any} />
            </div>
          )}

          {/* Milestones Timeline */}
          {agreement?.status === 'active' && milestones.length > 0 && (
            <div className="space-y-4 pt-2">
              <MilestoneTimeline
                milestones={milestones}
                tenderId={id}
                isContractor={false}
                walletBalance={walletBalance}
                signedProofUrls={signedProofUrls}
              />
            </div>
          )}
        </div>

        {/* Right Column: Sticky Metadata, Actions, & Bids */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
          {/* Metadata Card */}
          <Card className="border border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tender Information
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Estimated Budget</span>
                <span className="font-semibold text-sm tabular-nums text-foreground flex items-center gap-1">
                  <IndianRupee className="h-3.5 w-3.5 text-muted-foreground" />
                  {formatBudgetRange(tender.budget_min, tender.budget_max)}
                </span>
              </div>

              {tender.city && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Location</span>
                  <span className="font-medium text-foreground flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    {tender.city}{tender.area ? `, ${tender.area}` : ''}
                  </span>
                </div>
              )}

              {tender.desired_start && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Desired Start</span>
                  <span className="font-medium text-foreground flex items-center gap-1 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    {tender.desired_start}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                <span>Last Updated</span>
                <span className="tabular-nums flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {new Date(tender.updated_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Review Prompt if Completed */}
          {tender.status === 'completed' && !hasReviewed && (
            <Card className="border-accent/30 bg-accent/5">
              <CardContent className="p-4 space-y-3">
                <h3 className="font-semibold text-sm text-foreground">Project Completed</h3>
                <p className="text-xs text-muted-foreground">
                  Please take a moment to leave a performance review and rating for your contractor.
                </p>
                <Link
                  href={`/client/tenders/${tender.id}/review`}
                  className={cn(buttonVariants({ size: 'sm', className: 'w-full' }))}
                >
                  Leave Contractor Review
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Action Bar */}
          <div className="flex flex-col gap-2">
            {isDraft ? (
              <div className="flex flex-col gap-2">
                <Link
                  href={`/client/tenders/${id}/edit`}
                  className={cn(buttonVariants({ size: 'sm', className: 'w-full' }))}
                >
                  Continue Editing Draft
                </Link>
                <DeleteDraftButton tenderId={id} />
              </div>
            ) : tender.status === 'awarded' ? (
              <Link
                href={`/client/tenders/${id}/chat`}
                className={cn(buttonVariants({ variant: 'default', size: 'sm', className: 'w-full gap-2 justify-center' }))}
              >
                <MessageSquare className="h-4 w-4" /> Message Contractor
              </Link>
            ) : null}
          </div>

          {/* Bids Panel */}
          {(tender.status === 'published' || tender.status === 'awarded') && (
            <BidsPanel
              tenderId={tender.id}
              bids={bids.map((bid) => {
                const contractor = bid.contractor;
                const reviewsReceived = contractor?.reviews_received || [];
                const reviewCount = reviewsReceived.length;
                const avgRating =
                  reviewCount > 0
                    ? reviewsReceived.reduce((sum, r) => sum + r.rating, 0) / reviewCount
                    : null;
                return {
                  ...bid,
                  contractor: {
                    ...contractor,
                    avgRating,
                    reviewCount,
                  },
                };
              }) as any}
              isAwarded={tender.status === 'awarded'}
              estimateTotalMax={estimate?.total_max ?? null}
            />
          )}
        </div>
      </div>
    </div>
  );
}
