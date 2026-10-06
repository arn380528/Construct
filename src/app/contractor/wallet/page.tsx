import { createClient } from '@/lib/supabase/server';
import { WalletBalanceCard } from '@/components/wallet/WalletBalanceCard';
import { LedgerHistoryTable } from '@/components/wallet/LedgerHistoryTable';

export const metadata = {
  title: 'Wallet | Construct',
};

export default async function ContractorWalletPage() {
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user) return null;

  const { data: balanceData } = await supabase
    .from('wallet_balances')
    .select('balance')
    .eq('wallet_id', (await supabase.from('wallets').select('id').eq('user_id', userData.user.id).single()).data?.id || '')
    .single();

  const balance = parseFloat(balanceData?.balance || '0');

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Wallet</h1>
      
      <div className="grid gap-6 md:grid-cols-2">
        <WalletBalanceCard balance={balance} isContractor={true} />
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Transaction History</h2>
        <LedgerHistoryTable />
      </div>
    </div>
  );
}
