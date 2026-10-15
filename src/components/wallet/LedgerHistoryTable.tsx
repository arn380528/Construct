import { createClient } from '@/lib/supabase/server';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/escrow/format-currency';

interface MilestoneJoin {
  title?: string;
  tenders?: {
    title?: string;
  };
}

interface LedgerEntryRow {
  id: string;
  entry_type: string;
  amount: string | number;
  note: string | null;
  created_at: string;
  milestones?: MilestoneJoin | null;
}

export async function LedgerHistoryTable() {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData?.user) {
    return <div className="text-sm text-muted-foreground">Please sign in to view history.</div>;
  }

  const { data: walletData } = await supabase
    .from('wallets')
    .select('id')
    .eq('user_id', userData.user.id)
    .single();

  if (!walletData) {
    return <div className="text-sm text-muted-foreground">Wallet not found.</div>;
  }

  const { data: entries, error: entriesError } = await supabase
    .from('ledger_entries')
    .select(`
      id,
      entry_type,
      amount,
      note,
      created_at,
      milestones (
        title,
        tenders (
          title
        )
      )
    `)
    .eq('wallet_id', walletData.id)
    .order('created_at', { ascending: false });

  if (entriesError) {
    console.error('Failed to fetch ledger:', entriesError);
    return <div className="text-sm text-destructive">Failed to load ledger history.</div>;
  }

  const entryList = (entries || []) as unknown as LedgerEntryRow[];

  return (
    <Card className="border border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Transaction Activity</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table className="w-full">
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Related Project</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entryList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground text-xs">
                  No transaction activity recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              entryList.map((entry) => {
                const amount = typeof entry.amount === 'number' ? entry.amount : parseFloat(entry.amount);
                const isCredit = amount > 0;
                const milestoneTitle = entry.milestones?.title;
                const tenderTitle = entry.milestones?.tenders?.title;

                return (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                      {new Date(entry.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </TableCell>
                    <TableCell className="capitalize text-xs font-medium">
                      {entry.entry_type.replace(/_/g, ' ')}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {entry.note || '—'}
                    </TableCell>
                    <TableCell className="text-xs">
                      {tenderTitle ? (
                        <div>
                          <div className="font-medium text-foreground">{tenderTitle}</div>
                          {milestoneTitle && (
                            <div className="text-[11px] text-muted-foreground">{milestoneTitle}</div>
                          )}
                        </div>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell
                      className={`text-right font-semibold text-xs tabular-nums ${
                        isCredit
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-foreground'
                      }`}
                    >
                      {isCredit ? '+' : ''}
                      {formatCurrency(amount)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
