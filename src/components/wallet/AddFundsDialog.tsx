'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { addFunds } from '@/lib/escrow/escrow-actions';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';

export function AddFundsDialog() {
  const [amount, setAmount] = useState<string>('');
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const presets = [50000, 100000, 500000];

  const handleAddFunds = async () => {
    const value = parseFloat(amount);
    if (isNaN(value) || value <= 0) {
      toast.error('Please enter a valid positive amount.');
      return;
    }

    setIsPending(true);
    const result = await addFunds(value);
    setIsPending(false);

    if (result.ok) {
      toast.success('Funds added successfully!');
      setIsOpen(false);
      setAmount('');
    } else {
      toast.error(result.error || 'Failed to add funds');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {/* @ts-expect-error - asChild is a valid Radix property */}
      <DialogTrigger asChild>
        <Button>Add Funds</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Simulate Adding Funds</DialogTitle>
          <DialogDescription>
            This is a prototype. Adding funds here will simply credit your wallet out of nowhere. No real money is moved.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex gap-2 flex-wrap">
            {presets.map((p) => (
              <Button
                key={p}
                variant="outline"
                size="sm"
                onClick={() => setAmount(p.toString())}
              >
                ₹{p.toLocaleString('en-IN')}
              </Button>
            ))}
          </div>
          <Input
            type="number"
            placeholder="Amount in INR"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleAddFunds} disabled={isPending}>
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Add Funds
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
