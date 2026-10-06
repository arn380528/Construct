import { createClient } from '@/lib/supabase/server';
import { notFound, redirect } from 'next/navigation';
import { ChatThread } from '@/components/chat/ChatThread';
import { MessageComposer } from '@/components/chat/MessageComposer';
import { Button, buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, FileSignature } from 'lucide-react';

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
    .select('client_id, status, awarded_bid_id, title')
    .eq('id', id)
    .single();

  if (!tender || tender.client_id !== user.id || !tender.awarded_bid_id) {
    return notFound();
  }

  const { data: bid } = await supabase
    .from('bids')
    .select(`
      contractor_id,
      contractor:profiles!bids_contractor_id_fkey(full_name, company_name)
    `)
    .eq('id', tender.awarded_bid_id)
    .single();

  if (!bid) return notFound();

  const contractor = bid.contractor as unknown as { company_name: string | null; full_name: string };
  const otherPartyName = contractor.company_name || contractor.full_name;

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-100px)] flex flex-col border rounded-lg overflow-hidden bg-background">
      {/* Header */}
      <div className="border-b p-4 flex items-center justify-between bg-card shrink-0">
        <div className="flex items-center gap-3">
          <Link href={`/client/tenders/${id}`} className={buttonVariants({ variant: 'ghost', size: 'icon', className: 'shrink-0 h-8 w-8' })}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-semibold">{otherPartyName}</h1>
            <p className="text-xs text-muted-foreground truncate max-w-[250px] sm:max-w-sm">
              Re: {tender.title || 'Tender'}
            </p>
          </div>
        </div>

        {tender.status === 'awarded' && (
          <Link href={`/client/tenders/${id}/agreement`} className={buttonVariants({ size: 'sm', className: 'gap-2 shrink-0' })}>
            <FileSignature className="h-4 w-4" />
            <span className="hidden sm:inline">Proceed to agreement</span>
            <span className="sm:hidden">Agreement</span>
          </Link>
        )}
      </div>

      <ChatThread 
        bidId={tender.awarded_bid_id} 
        currentUserId={user.id} 
        otherPartyName={otherPartyName} 
      />
      <MessageComposer bidId={tender.awarded_bid_id} />
    </div>
  );
}
