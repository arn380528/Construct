'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import { raiseDispute } from '@/lib/disputes/dispute-actions';
import { toast } from 'sonner';
import { Loader2, Flag } from 'lucide-react';

export function DisputeButton({ milestoneId }: { milestoneId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [reason, setReason] = useState('');

  const handleDispute = async () => {
    if (!reason.trim()) {
      toast.error('Reason is required');
      return;
    }

    setIsPending(true);
    const result = await raiseDispute(milestoneId, reason);
    setIsPending(false);

    if (result.ok) {
      toast.success('Dispute flagged for admin review.');
      setIsOpen(false);
      setReason('');
    } else {
      toast.error(result.error || 'Failed to raise dispute');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {/* @ts-expect-error - asChild is a valid Radix property */}
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-red-600">
          <Flag className="h-4 w-4 mr-2" /> Something wrong? Flag for admin
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Flag for Admin Review</DialogTitle>
          <DialogDescription>
            If you believe there is an issue with this milestone that requires administrative intervention, please provide the details below.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Textarea
            placeholder="Explain the issue..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDispute} disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Submit Flag
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
