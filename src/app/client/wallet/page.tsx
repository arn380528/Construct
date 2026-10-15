import { createClient } from '@/lib/supabase/server';
import { WalletBalanceCard } from '@/components/wallet/WalletBalanceCard';
import { LedgerHistoryTable } from '@/components/wallet/LedgerHistoryTable';
import { PageHeader } from '@/components/ui/page-header';

export const metadata = {
  title: 'Wallet',
};

export default async function ClientWalletPage() {
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user) return null;

  const { data: wallet } = await supabase
    .from('wallets')
    .select('id')
    .eq('user_id', userData.user.id)
    .single();

  const { data: balanceData } = await supabase
    .from('wallet_balances')
    .select('balance')
    .eq('wallet_id', wallet?.id || '')
    .single();

  const balance = parseFloat(balanceData?.balance || '0');

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="Escrow Wallet"
        description="Fund milestone payments securely. Funds are held in escrow and released only upon your approval."
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <WalletBalanceCard balance={balance} isContractor={false} />
      </div>

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-foreground">Transaction History</h2>
        <LedgerHistoryTable />
      </div>
    </div>
  );
}
