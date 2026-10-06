import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/escrow/format-currency';
import { AddFundsDialog } from './AddFundsDialog';

interface WalletBalanceCardProps {
  balance: number;
  isContractor?: boolean;
}

export function WalletBalanceCard({ balance, isContractor }: WalletBalanceCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">Wallet Balance</CardTitle>
        {!isContractor && <AddFundsDialog />}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{formatCurrency(balance)}</div>
        <p className="text-xs text-muted-foreground mt-1">
          Simulated balance — no real money
        </p>
      </CardContent>
    </Card>
  );
}
