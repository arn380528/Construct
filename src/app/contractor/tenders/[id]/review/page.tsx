import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ReviewForm } from '@/components/reviews/ReviewForm';

export const metadata = { title: 'Leave a Review - Construct' };

export default async function ContractorReviewPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData?.user) redirect('/login');

  const { data: tender } = await supabase
    .from('tenders')
    .select(`
      id, 
      status, 
      client_id, 
      profiles!tenders_client_id_fkey(full_name),
      awarded_bid_id,
      bids!tenders_awarded_bid_fk(contractor_id)
    `)
    .eq('id', params.id)
    .single();

  if (!tender) redirect('/contractor/tenders');
  
  // @ts-expect-error bids is an object
  if (tender.bids?.contractor_id !== userData.user.id) redirect('/contractor/tenders');
  if (tender.status !== 'completed') redirect(`/contractor/tenders/${tender.id}`);

  // @ts-expect-error profiles is an object
  const clientName = tender.profiles?.full_name || 'Client';

  // Check if review already exists
  const { data: existingReview } = await supabase
    .from('reviews')
    .select('id')
    .eq('tender_id', tender.id)
    .eq('reviewer_id', userData.user.id)
    .maybeSingle();

  if (existingReview) {
    redirect(`/contractor/tenders/${tender.id}`);
  }

  return (
    <div className="container mx-auto p-4 md:p-6">
      <ReviewForm 
        tenderId={tender.id} 
        revieweeId={tender.client_id} 
        revieweeName={clientName} 
        returnUrl={`/contractor/tenders/${tender.id}`} 
      />
    </div>
  );
}
