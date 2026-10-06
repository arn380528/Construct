import { createClient } from '@/lib/supabase/server';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/escrow/format-currency';

export async function LedgerHistoryTable() {
  const supabase = await createClient();

  // Fetch the user's wallet
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData?.user) {
    return <div>Please sign in to view history.</div>;
  }

  const { data: walletData } = await supabase
    .from('wallets')
    .select('id')
    .eq('user_id', userData.user.id)
    .single();

  if (!walletData) {
    return <div>Wallet not found.</div>;
  }

  // Fetch ledger entries, joining milestones and tenders for titles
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
    return <div>Failed to load ledger history.</div>;
  }

  return (
    <div className="rounded-md border mt-6 overflow-x-auto">
      <Table className="w-full">
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Related To</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                No ledger history yet.
              </TableCell>
            </TableRow>
          ) : (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            entries.map((entry: any) => {
              const amount = parseFloat(entry.amount as string);
              const isCredit = amount > 0;
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const milestones = entry.milestones as any;
              const milestoneTitle = milestones?.title;
              const tenderTitle = milestones?.tenders?.title;

              return (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap">
                    {new Date(entry.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="capitalize">
                    {entry.entry_type.replace('_', ' ')}
                  </TableCell>
                  <TableCell>{entry.note || '-'}</TableCell>
                  <TableCell>
                    {tenderTitle ? (
                      <div>
                        <div className="font-medium">{tenderTitle}</div>
                        <div className="text-xs text-muted-foreground">{milestoneTitle}</div>
                      </div>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell
                    className={`text-right font-medium ${isCredit ? 'text-green-600' : 'text-red-600'}`}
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
    </div>
  );
}
