import { createClient } from '@/lib/supabase/server';
import { notFound, redirect } from 'next/navigation';
import { AgreementEditor } from '@/components/agreement/AgreementEditor';
import { AgreementStatusBadge } from '@/components/agreement/AgreementStatusBadge';
import { Button, buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, MessageSquare } from 'lucide-react';

export default async function ContractorAgreementPage({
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
    .select('status, awarded_bid_id, title')
    .eq('id', id)
    .single();

  if (!tender || tender.status !== 'awarded' || !tender.awarded_bid_id) {
    return notFound();
  }

  const { data: bid } = await supabase
    .from('bids')
    .select('contractor_id')
    .eq('id', tender.awarded_bid_id)
    .single();

  if (!bid || bid.contractor_id !== user.id) return notFound();

  // Fetch agreement if exists
  const { data: agreement } = await supabase
    .from('agreements')
    .select('*')
    .eq('bid_id', tender.awarded_bid_id)
    .maybeSingle();

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/contractor/tenders/${id}`} className={buttonVariants({ variant: 'ghost', size: 'icon' })}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Work Agreement</h1>
            <p className="text-muted-foreground text-sm">
              Re: {tender.title || 'Untitled Project'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {agreement && <AgreementStatusBadge status={agreement.status} />}
          <Link href={`/contractor/tenders/${id}/chat`} className={buttonVariants({ variant: 'outline', size: 'sm', className: 'gap-2' })}>
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">Chat</span>
          </Link>
        </div>
      </div>

      <AgreementEditor 
        tenderId={id}
        isClient={false}
        agreement={agreement}
      />
    </div>
  );
}
