import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ReviewForm } from '@/components/reviews/ReviewForm';

export const metadata = { title: 'Leave a Review - Construct' };

export default async function ClientReviewPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData?.user) redirect('/login');

  const { data: tender } = await supabase
    .from('tenders')
    .select(`
      id, 
      status, 
      client_id, 
      awarded_bid_id,
      bids!tenders_awarded_bid_fk(contractor_id, profiles!bids_contractor_id_fkey(full_name))
    `)
    .eq('id', params.id)
    .single();

  if (!tender) redirect('/client/tenders');
  if (tender.client_id !== userData.user.id) redirect('/client/tenders');
  if (tender.status !== 'completed') redirect(`/client/tenders/${tender.id}`);

  // @ts-expect-error bids is object since awarded_bid_id is a single relation
  const contractorId = tender.bids?.contractor_id;
  // @ts-expect-error bids is object
  const contractorName = tender.bids?.profiles?.full_name || 'Contractor';

  // Check if review already exists
  const { data: existingReview } = await supabase
    .from('reviews')
    .select('id')
    .eq('tender_id', tender.id)
    .eq('reviewer_id', userData.user.id)
    .maybeSingle();

  if (existingReview) {
    redirect(`/client/tenders/${tender.id}`);
  }

  return (
    <div className="container mx-auto p-4 md:p-6">
      <ReviewForm 
        tenderId={tender.id} 
        revieweeId={contractorId} 
        revieweeName={contractorName} 
        returnUrl={`/client/tenders/${tender.id}`} 
      />
    </div>
  );
}
