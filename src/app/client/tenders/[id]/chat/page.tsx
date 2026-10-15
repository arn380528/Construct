import { createClient } from '@/lib/supabase/server';
import { notFound, redirect } from 'next/navigation';
import { ChatContainer } from '@/components/chat/ChatContainer';
import type { TenderStatus } from '@/types/database';

export default async function ClientChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return redirect('/login');

  const { data: tender } = await supabase
    .from('tenders')
    .select('id, client_id, status, awarded_bid_id, title')
    .eq('id', id)
    .single();

  if (!tender || tender.client_id !== user.id || !tender.awarded_bid_id) {
    return notFound();
  }

  const { data: bid } = await supabase
    .from('bids')
    .select(`
      id,
      amount,
      contractor_id,
      contractor:profiles!bids_contractor_id_fkey(full_name, company_name, is_verified)
    `)
    .eq('id', tender.awarded_bid_id)
    .single();

  if (!bid) return notFound();

  const contractor = bid.contractor as unknown as {
    company_name: string | null;
    full_name: string;
    is_verified?: boolean;
  };
  const otherPartyName = contractor.company_name || contractor.full_name;

  return (
    <ChatContainer
      bidId={tender.awarded_bid_id}
      currentUserId={user.id}
      tenderId={tender.id}
      tenderTitle={tender.title || 'Untitled Tender'}
      tenderStatus={tender.status as TenderStatus}
      bidAmount={bid.amount}
      counterpartName={otherPartyName}
      counterpartRole="Contractor"
      isCounterpartVerified={contractor.is_verified}
      backHref={`/client/tenders/${id}`}
      agreementHref={`/client/tenders/${id}/agreement`}
      tenderHref={`/client/tenders/${id}`}
    />
  );
}
