import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { DetailsSummary } from '@/components/tender/DetailsSummary';
import { formatBudgetRange } from '@/lib/constants/format';
import { TENDER_PHOTOS_BUCKET } from '@/lib/storage/tender-photos';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Calendar, IndianRupee, MessageSquare } from 'lucide-react';
import type { FormSchema } from '@/lib/forms/schema-types';
import { buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
import { BidForm } from './BidForm';
import { BidStatusBadge } from '@/components/tender/BidStatusBadge';
import type { BidStatus } from '@/types/database';
import { MilestoneTimeline } from '@/components/milestones/MilestoneTimeline';

export default async function ContractorTenderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return notFound();

  // 1. Fetch Tender, Estimate, and current Bid
  const { data: tender, error } = await supabase
    .from('tenders')
    .select(`
      *,
      categories(name, icon, form_schema),
      estimates!inner(total_min, total_max, duration_days, assumptions, milestones)
    `)
    .eq('id', id)
    .single();

  if (error || !tender) {
    // If not found, either it doesn't exist, it's a draft, or RLS blocked it
    notFound();
  }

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

  // 2. Generate signed URLs for photos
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

  // 3. Fetch Milestones if Agreement is active
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let milestones: any[] = [];
  let walletBalance = 0;
  let hasReviewed = false;
  const signedProofUrls: Record<string, string[]> = {};
  let agreementStatus = null;

  if (bid?.status === 'accepted') {
    const { data: agreement } = await supabase
      .from('agreements')
      .select('status')
      .eq('tender_id', id)
      .maybeSingle();
    
    agreementStatus = agreement?.status;

    if (agreementStatus === 'active') {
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
      
      const { data: wallet } = await supabase.from('wallets').select('id').eq('user_id', user.id).single();
      if (wallet) {
        const { data: balData } = await supabase.from('wallet_balances').select('balance').eq('wallet_id', wallet.id).single();
        walletBalance = parseFloat(balData?.balance || '0');
      }
      
      if (tender.status === 'completed') {
        const { data: rev } = await supabase.from('reviews').select('id').eq('tender_id', tender.id).eq('reviewer_id', user.id).maybeSingle();
        if (rev) hasReviewed = true;
      }
    }
  }

  const displayTitle = tender.title?.trim() || 'Untitled job';

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Review Prompt if Completed */}
      {tender.status === 'completed' && !hasReviewed && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-primary">Project Completed</h3>
              <p className="text-sm text-muted-foreground">Please leave a review for the client.</p>
            </div>
            <Link href={`/contractor/tenders/${tender.id}/review`} className={buttonVariants({ variant: 'default' })}>
              Leave a Review
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Bid Status Banner */}
      {bid && (
        <div className={`p-4 rounded-lg flex items-center justify-between border ${
          bid.status === 'accepted' ? 'bg-green-50 border-green-200' :
          bid.status === 'rejected' ? 'bg-red-50 border-red-200' :
          bid.status === 'withdrawn' ? 'bg-slate-50 border-slate-200' :
          'bg-blue-50 border-blue-200'
        }`}>
          <div>
            <h2 className="font-semibold">Your Bid is <span className="capitalize">{bid.status}</span></h2>
            {bid.status === 'submitted' && <p className="text-sm text-muted-foreground">Waiting for client review.</p>}
            {bid.status === 'accepted' && <p className="text-sm text-green-700">Congratulations! The client has accepted your bid.</p>}
          </div>
          <div className="flex flex-col items-end gap-2">
            <BidStatusBadge status={bid.status as BidStatus} />
            {bid.status === 'accepted' && (
              <Link href={`/contractor/tenders/${id}/chat`} className={buttonVariants({ size: 'sm', variant: 'default', className: 'gap-2' })}>
                <MessageSquare className="h-4 w-4" /> Message Client
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Milestones Timeline */}
      {agreementStatus === 'active' && milestones.length > 0 && (
        <MilestoneTimeline
          milestones={milestones}
          tenderId={id}
          isContractor={true}
          walletBalance={walletBalance}
          signedProofUrls={signedProofUrls}
        />
      )}

      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold tracking-tight">{displayTitle}</h1>
        </div>
        <p className="text-muted-foreground">{category.icon} {category.name}</p>
      </div>

      {/* Meta info */}
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground bg-card border rounded-lg p-4">
        {tender.city && (
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4" /> {tender.city}{tender.area ? `, ${tender.area}` : ''}
          </span>
        )}
        {estimate && (
          <span className="flex items-center gap-1">
            <IndianRupee className="h-4 w-4" />
            {formatBudgetRange(estimate.total_min, estimate.total_max)}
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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

      {/* Work Details & Estimate Assumptions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

        {estimate && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex justify-between">
                <span>Estimate Summary</span>
                {estimate.duration_days && <span className="font-normal text-muted-foreground">~{estimate.duration_days} days</span>}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-2">Assumptions</h4>
                <ul className="list-disc pl-5 space-y-1 text-sm">
                  {estimate.assumptions?.length ? estimate.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  )) : <li>None provided.</li>}
                </ul>
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-2">Suggested Milestones</h4>
                <ul className="space-y-1 text-sm">
                  {estimate.milestones?.length ? estimate.milestones.map((m, i) => (
                    <li key={i} className="flex justify-between border-b pb-1 last:border-0">
                      <span>{m.title}</span>
                      <span className="font-medium">{m.percentage}%</span>
                    </li>
                  )) : <li>None provided.</li>}
                </ul>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Bidding Section */}
      <div className="pt-4" id="bid-section">
        {tender.status === 'published' || bid ? (
          <BidForm
            tenderId={tender.id}
            initialMilestones={estimate.milestones || []}
            existingBid={bid ? {
              id: bid.id,
              price: bid.price,
              timeline_days: bid.timeline_days,
              note: bid.note,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              proposed_milestones: bid.proposed_milestones as any,
              status: bid.status as BidStatus
            } : null}
          />
        ) : (
          <div className="bg-muted p-6 rounded-lg text-center">
            <h3 className="font-semibold text-lg mb-1">Bidding Closed</h3>
            <p className="text-muted-foreground text-sm">This tender is no longer accepting bids.</p>
          </div>
        )}
      </div>
    </div>
  );
}
