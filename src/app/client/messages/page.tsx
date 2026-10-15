import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { MessageSquare, ArrowRight, ShieldCheck, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { TenderStatus } from '@/types/database';

export const metadata = {
  title: 'Messages',
};

export default async function ClientMessagesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return redirect('/login');

  const { data: tenders } = await supabase
    .from('tenders')
    .select(`
      id,
      title,
      status,
      awarded_bid_id,
      updated_at,
      bid:bids!tenders_awarded_bid_id_fkey(
        id,
        amount,
        contractor:profiles!bids_contractor_id_fkey(full_name, company_name, is_verified)
      )
    `)
    .eq('client_id', user.id)
    .not('awarded_bid_id', 'is', null)
    .order('updated_at', { ascending: false });

  const bidIds = tenders?.map((t) => t.awarded_bid_id).filter((id): id is string => Boolean(id)) || [];

  const latestMessageMap: Record<string, { body: string; createdAt: string }> = {};

  if (bidIds.length > 0) {
    const { data: messages } = await supabase
      .from('messages')
      .select('bid_id, body, created_at')
      .in('bid_id', bidIds)
      .order('created_at', { ascending: false });

    if (messages) {
      for (const msg of messages) {
        if (!latestMessageMap[msg.bid_id]) {
          latestMessageMap[msg.bid_id] = {
            body: msg.body,
            createdAt: msg.created_at,
          };
        }
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        description="Direct project communication with your awarded contractors."
      />

      {!tenders || tenders.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No messages yet"
          description="Direct conversations open automatically when you accept and award a contractor's bid."
          action={
            <Link
              href="/client/tenders"
              className="inline-flex items-center text-sm font-medium text-accent hover:underline"
            >
              View your tenders &rarr;
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3">
          {tenders.map((tender) => {
            const bid = tender.bid as unknown as {
              id: string;
              amount: number;
              contractor: {
                full_name: string;
                company_name: string | null;
                is_verified?: boolean;
              };
            } | null;

            if (!bid) return null;

            const contractorName = bid.contractor?.company_name || bid.contractor?.full_name || 'Contractor';
            const latest = latestMessageMap[bid.id];
            const timeAgo = latest
              ? formatDistanceToNow(new Date(latest.createdAt), { addSuffix: true })
              : formatDistanceToNow(new Date(tender.updated_at), { addSuffix: true });

            return (
              <Link
                key={tender.id}
                href={`/client/tenders/${tender.id}/chat`}
                className="group block"
              >
                <Card className="transition-colors hover:border-accent/40 hover:bg-muted/20">
                  <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm mt-0.5">
                        {contractorName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-sm text-foreground group-hover:text-accent transition-colors truncate">
                            {contractorName}
                          </h3>
                          {bid.contractor?.is_verified && (
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                          <StatusBadge
                            status={tender.status as TenderStatus}
                            className="text-[10px] h-4"
                          />
                        </div>
                        <p className="text-xs text-muted-foreground truncate font-medium">
                          Project: {tender.title || 'Untitled Tender'}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-1 text-foreground/80">
                          {latest?.body || 'No messages sent yet. Click to start discussion.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {timeAgo}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
