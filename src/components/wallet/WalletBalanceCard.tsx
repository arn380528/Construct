import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/escrow/format-currency';
import { AddFundsDialog } from './AddFundsDialog';
import { Wallet, ShieldCheck } from 'lucide-react';

interface WalletBalanceCardProps {
  balance: number;
  isContractor?: boolean;
}

export function WalletBalanceCard({ balance, isContractor }: WalletBalanceCardProps) {
  return (
    <Card className="border border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <Wallet className="h-4 w-4" />
          </div>
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {isContractor ? 'Earnings Balance' : 'Escrow Balance'}
          </CardTitle>
        </div>
        {!isContractor && <AddFundsDialog />}
      </CardHeader>
      <CardContent className="pt-2">
        <div className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
          {formatCurrency(balance)}
        </div>
        <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          Simulated escrow ledger — zero transaction fees
        </p>
      </CardContent>
    </Card>
  );
}
