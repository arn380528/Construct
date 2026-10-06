'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { fundMilestone } from '@/lib/escrow/escrow-actions';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/escrow/format-currency';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

interface FundMilestoneDialogProps {
  milestoneId: string;
  amount: number;
  walletBalance: number;
}

export function FundMilestoneDialog({ milestoneId, amount, walletBalance }: FundMilestoneDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const hasEnoughFunds = walletBalance >= amount;

  const handleFund = async (e: React.MouseEvent) => {
    e.preventDefault();
    setIsPending(true);
    const result = await fundMilestone(milestoneId);
    setIsPending(false);

    if (result.ok) {
      toast.success('Milestone funded successfully!');
    } else {
      toast.error(result.error || 'Failed to fund milestone');
    }
  };

  return (
    <AlertDialog>
      {/* @ts-expect-error - asChild is a valid Radix property */}
      <AlertDialogTrigger asChild>
        <Button>Fund Milestone</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Fund this milestone</AlertDialogTitle>
          {/* @ts-expect-error - asChild is a valid Radix property */}
          <AlertDialogDescription asChild>
            <div className="space-y-4 mt-2">
              <div className="flex justify-between items-center bg-muted p-3 rounded-md">
                <span>Milestone Amount</span>
                <span className="font-medium text-foreground">{formatCurrency(amount)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Your Wallet Balance</span>
                <span className={`font-medium ${hasEnoughFunds ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(walletBalance)}
                </span>
              </div>
              {!hasEnoughFunds && (
                <div className="text-red-600 text-sm font-medium">
                  Insufficient funds. Please add funds to your wallet to continue.
                </div>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          {hasEnoughFunds ? (
            <Button onClick={handleFund} disabled={isPending}>
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Fund from Wallet
            </Button>
          ) : (
            <Link href="/client/wallet" className={buttonVariants({ variant: 'default' })}>
              Go to Wallet
            </Link>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
