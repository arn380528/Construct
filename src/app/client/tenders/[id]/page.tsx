import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { DetailsSummary } from '@/components/tender/DetailsSummary';
import { TenderStatusBadge } from '@/components/tender/TenderStatusBadge';
import { formatBudgetRange } from '@/lib/constants/format';
import { TENDER_PHOTOS_BUCKET } from '@/lib/storage/tender-photos';
import { DeleteDraftButton } from './DeleteDraftButton';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Calendar, IndianRupee } from 'lucide-react';
import Link from 'next/link';
import type { FormSchema } from '@/lib/forms/schema-types';
import type { TenderStatus } from '@/types/database';
import { EstimateDisplay } from '@/components/tender/EstimateDisplay';
import { BidsPanel } from './BidsPanel';
import { MessageSquare } from 'lucide-react';
import { MilestoneTimeline } from '@/components/milestones/MilestoneTimeline';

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

  let bids: any[] = [];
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
    if (bidsData) bids = bidsData;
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
            signedProofUrls[m.id] = urls.map(u => u.signedUrl).filter(Boolean) as string[];
          }
        }
      }
    }
    const { data: uData } = await supabase.auth.getUser();
    if (uData?.user) {
      const { data: wallet } = await supabase.from('wallets').select('id').eq('user_id', uData.user.id).single();
      if (wallet) {
        const { data: balData } = await supabase.from('wallet_balances').select('balance').eq('wallet_id', wallet.id).single();
        walletBalance = parseFloat(balData?.balance || '0');
      }
      
      if (tender.status === 'completed') {
        const { data: rev } = await supabase.from('reviews').select('id').eq('tender_id', tender.id).eq('reviewer_id', uData.user.id).maybeSingle();
        if (rev) hasReviewed = true;
      }
    }
  }

  const isDraft = tender.status === 'draft';
  const displayTitle = tender.title?.trim() || 'Untitled draft';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold tracking-tight">{displayTitle}</h1>
          <TenderStatusBadge status={tender.status as TenderStatus} />
        </div>
        <p className="text-muted-foreground">{category.name}</p>
      </div>

      {/* Meta info */}
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        {tender.city && (
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4" /> {tender.city}{tender.area ? `, ${tender.area}` : ''}
          </span>
        )}
        {(tender.budget_min != null || tender.budget_max != null) && (
          <span className="flex items-center gap-1">
            <IndianRupee className="h-4 w-4" />
            {formatBudgetRange(tender.budget_min, tender.budget_max)}
          </span>
        )}
        {tender.desired_start && (
          <span className="flex items-center gap-1">
            <Calendar className="h-4 w-4" /> Start: {tender.desired_start}
          </span>
        )}
      </div>

      {/* Description */}
      {tender.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{tender.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Photos */}
      {photoUrls.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Photos ({photoUrls.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {photoUrls.map((url, i) => (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="aspect-square rounded-lg overflow-hidden border bg-muted block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Photo ${i + 1}`}
                    className="w-full h-full object-cover hover:scale-105 transition-transform"
                  />
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Work Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Work Details</CardTitle>
        </CardHeader>
        <CardContent>
          <DetailsSummary
            schema={category.form_schema}
            details={(tender.details || {}) as Record<string, unknown>}
          />
        </CardContent>
      </Card>

      {/* Estimate */}
      {estimate && estimate.line_items && (
        <div>
          <h2 className="text-lg font-semibold mb-4">AI Estimate</h2>
          <EstimateDisplay estimate={estimate as any} />
        </div>
      )}

      {/* Milestones */}
      {agreement?.status === 'active' && milestones.length > 0 && (
        <MilestoneTimeline
          milestones={milestones}
          tenderId={id}
          isContractor={false}
          walletBalance={walletBalance}
          signedProofUrls={signedProofUrls}
        />
      )}

      {/* Bids Panel */}
      {(tender.status === 'published' || tender.status === 'awarded') && (
        <BidsPanel
          tenderId={tender.id}
          bids={bids.map(bid => {
            const contractor = bid.contractor as any;
            const reviewsReceived = contractor?.reviews_received || [];
            const reviewCount = reviewsReceived.length;
            const avgRating = reviewCount > 0 
              ? reviewsReceived.reduce((sum: number, r: any) => sum + r.rating, 0) / reviewCount 
              : null;
            return {
              ...bid,
              contractor: {
                ...contractor,
                avgRating,
                reviewCount
              }
            };
          }) as any}
          isAwarded={tender.status === 'awarded'}
          estimateTotalMax={estimate?.total_max ?? null}
        />
      )}

      {/* Action bar */}
      
      {tender.status === 'completed' && !hasReviewed && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-primary">Project Completed</h3>
              <p className="text-sm text-muted-foreground">Please leave a review for the contractor.</p>
            </div>
            <Link href={`/client/tenders/${tender.id}/review`} className={cn(buttonVariants({ variant: 'default' }))}>
              Leave a Review
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3 pt-4 border-t items-center justify-between">
        <div className="flex gap-3">
          {isDraft ? (
            <>
              <Link
                href={`/client/tenders/${id}/edit`}
                className={cn(buttonVariants())}
              >
                Edit & Generate Estimate
              </Link>
              <DeleteDraftButton tenderId={id} />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Editing is locked after publishing.
            </p>
          )}
        </div>

        {tender.status === 'awarded' && (
          <Link href={`/client/tenders/${id}/chat`} className={buttonVariants({ variant: 'default', className: 'gap-2' })}>
            <MessageSquare className="h-4 w-4" /> Message Contractor
          </Link>
        )}
      </div>
    </div>
  );
}
