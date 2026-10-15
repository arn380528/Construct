import { createClient } from '@/lib/supabase/server';
import { notFound, redirect } from 'next/navigation';
import { ChatContainer } from '@/components/chat/ChatContainer';
import type { TenderStatus } from '@/types/database';

export default async function ContractorChatPage({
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
    .select(`
      id,
      status, 
      awarded_bid_id, 
      title,
      client:profiles!tenders_client_id_fkey(full_name)
    `)
    .eq('id', id)
    .single();

  if (!tender || !tender.awarded_bid_id) {
    return notFound();
  }

  const { data: bid } = await supabase
    .from('bids')
    .select('id, amount, contractor_id')
    .eq('id', tender.awarded_bid_id)
    .single();

  if (!bid || bid.contractor_id !== user.id) return notFound();

  const client = tender.client as unknown as { full_name: string };
  const otherPartyName = client?.full_name || 'Client';

  return (
    <ChatContainer
      bidId={tender.awarded_bid_id}
      currentUserId={user.id}
      tenderId={tender.id}
      tenderTitle={tender.title || 'Untitled Tender'}
      tenderStatus={tender.status as TenderStatus}
      bidAmount={bid.amount}
      counterpartName={otherPartyName}
      counterpartRole="Client"
      backHref={`/contractor/tenders/${id}`}
      agreementHref={`/contractor/tenders/${id}/agreement`}
      tenderHref={`/contractor/tenders/${id}`}
    />
  );
}
