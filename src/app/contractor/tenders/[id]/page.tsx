import * as React from 'react';
import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { DetailsSummary } from '@/components/tender/DetailsSummary';
import { formatBudgetRange } from '@/lib/constants/format';
import { TENDER_PHOTOS_BUCKET } from '@/lib/storage/tender-photos';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Calendar, IndianRupee, MessageSquare, ArrowLeft } from 'lucide-react';
import type { FormSchema } from '@/lib/forms/schema-types';
import { buttonVariants } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import Link from 'next/link';
import { BidForm } from './BidForm';
import { BidStatusBadge } from '@/components/tender/BidStatusBadge';
import type { BidStatus } from '@/types/database';
import type { MilestoneItem } from '@/components/tender/MilestoneSplitEditor';
import { MilestoneTimeline } from '@/components/milestones/MilestoneTimeline';
import { getCategoryIcon } from '@/lib/constants/category-icons';
import { cn } from '@/lib/utils';

import { ClientProfileCard } from '@/components/tender/ClientProfileCard';
import { parseClientDetails } from '@/lib/auth/profile-utils';

export default async function ContractorTenderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return notFound();

  const { data: tender, error } = await supabase
    .from('tenders')
    .select(`
      *,
      categories(name, icon, form_schema),
      estimates!inner(total_min, total_max, duration_days, assumptions, milestones),
      client:profiles!tenders_client_id_fkey(
        id,
        full_name,
        city,
        bio,
        is_verified,
        created_at
      )
    `)
    .eq('id', id)
    .single();

  if (error || !tender) {
    notFound();
  }

  const clientProfile = tender.client as unknown as {
    id: string;
    full_name: string;
    city?: string | null;
    bio?: string | null;
    is_verified?: boolean;
    created_at?: string;
  } | null;
  const clientDetails = parseClientDetails(clientProfile);

  const { data: bid } = await supabase
    .from('bids')
    .select('*')
    .eq('tender_id', id)
    .eq('contractor_id', user.id)
    .single();

  const category = tender.categories as unknown as {
    name: string;
    icon: string | null;
    form_schema: FormSchema;
  };
  const estimate = tender.estimates as unknown as {
    total_min: number;
    total_max: number;
    duration_days: number | null;
    assumptions: string[];
    milestones: { title: string; percentage: number }[];
  };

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

  let milestones: any[] = [];
  let walletBalance = 0;
  let hasReviewed = false;
  let agreementStatus: string | null = null;
  const signedProofUrls: Record<string, string[]> = {};

  if (bid?.status === 'accepted') {
    const { data: agreement } = await supabase
      .from('agreements')
      .select('status')
      .eq('tender_id', id)
      .maybeSingle();

    agreementStatus = agreement?.status || null;

    if (agreementStatus === 'active') {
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

      const { data: wData } = await supabase.from('wallets').select('id').eq('user_id', user.id).single();
      if (wData) {
        const { data: bData } = await supabase.from('wallet_balances').select('balance').eq('wallet_id', wData.id).single();
        walletBalance = parseFloat(bData?.balance || '0');
      }

      const { data: rev } = await supabase.from('reviews').select('id').eq('tender_id', id).eq('reviewer_id', user.id).maybeSingle();
      if (rev) hasReviewed = true;
    }
  }

  const categoryIconName = category?.icon || null;
  const displayTitle = tender.title?.trim() || 'Untitled Job';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title={displayTitle}
        description={
          <span className="inline-flex items-center gap-1.5">
            {React.createElement(getCategoryIcon(categoryIconName), {
              className: 'h-4 w-4 shrink-0 text-muted-foreground',
            })}
            <span>{category?.name || 'General Construction'}</span>
          </span>
        }
        breadcrumb={
          <Link href="/contractor/tenders" className="hover:text-foreground transition-colors flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Tender Feed
          </Link>
        }
      />

      {/* Two Column Layout on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Scope, Description, Photos, Milestones */}
        <div className="lg:col-span-7 space-y-6">
          {/* Review Prompt if Completed */}
          {tender.status === 'completed' && !hasReviewed && (
            <Card className="border-accent/30 bg-accent/5">
              <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-sm text-foreground">Project Completed</h3>
                  <p className="text-xs text-muted-foreground">Please leave a review for the client.</p>
                </div>
                <Link
                  href={`/contractor/tenders/${tender.id}/review`}
                  className={cn(buttonVariants({ size: 'sm' }))}
                >
                  Leave a Review
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Milestones Timeline */}
          {agreementStatus === 'active' && milestones.length > 0 && (
            <div className="space-y-4">
              <MilestoneTimeline
                milestones={milestones}
                tenderId={id}
                isContractor={true}
                walletBalance={walletBalance}
                signedProofUrls={signedProofUrls}
              />
            </div>
          )}

          {/* Description */}
          {tender.description && (
            <Card className="border border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Project Description</CardTitle>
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
        </div>

        {/* Right Column: Sticky Bid Status / Bid Form & Project Details */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
          {/* Bid Status Banner if Bid Submitted */}
          {bid && (
            <Card className="border border-border bg-card">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Your Proposal</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {bid.status === 'submitted' && 'Under review by the client.'}
                      {bid.status === 'accepted' && 'Congratulations! Your bid was accepted.'}
                      {bid.status === 'rejected' && 'Client selected another contractor.'}
                    </p>
                  </div>
                  <BidStatusBadge status={bid.status as BidStatus} />
                </div>

                {bid.status === 'accepted' && (
                  <Link
                    href={`/contractor/tenders/${id}/chat`}
                    className={cn(buttonVariants({ size: 'sm', className: 'w-full gap-2 justify-center' }))}
                  >
                    <MessageSquare className="h-4 w-4" /> Message Client
                  </Link>
                )}
              </CardContent>
            </Card>
          )}

          {/* Client Profile Card with Verified Contact & Aadhaar */}
          <ClientProfileCard
            client={
              clientProfile || {
                id: tender.client_id,
                full_name: 'Client',
                city: tender.city,
                is_verified: false,
              }
            }
            details={clientDetails}
          />

          {/* Project Details Overview Card */}
          <Card className="border border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Job Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Estimated Budget</span>
                <span className="font-semibold text-sm tabular-nums text-foreground flex items-center gap-1">
                  <IndianRupee className="h-3.5 w-3.5 text-muted-foreground" />
                  {formatBudgetRange(estimate.total_min, estimate.total_max)}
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

              {estimate.duration_days && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Target Duration</span>
                  <span className="font-medium text-foreground tabular-nums">
                    ~{estimate.duration_days} days
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Submit or Manage Proposal */}
          {tender.status === 'published' || bid ? (
            <Card className="border border-border">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold">
                  {bid ? 'Manage Your Proposal' : 'Submit a Proposal'}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <BidForm
                  tenderId={tender.id}
                  initialMilestones={(estimate.milestones || []) as MilestoneItem[]}
                  existingBid={
                    bid
                      ? {
                          id: bid.id,
                          price: bid.price,
                          timeline_days: bid.timeline_days,
                          note: bid.note,
                          proposed_milestones: (bid.proposed_milestones as unknown as MilestoneItem[]) || [],
                          status: bid.status as BidStatus,
                        }
                      : null
                  }
                />
              </CardContent>
            </Card>
          ) : (
            <Card className="border border-border bg-muted/40">
              <CardContent className="p-6 text-center">
                <h3 className="font-semibold text-sm mb-1">Bidding Closed</h3>
                <p className="text-muted-foreground text-xs">This tender is no longer accepting proposals.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
