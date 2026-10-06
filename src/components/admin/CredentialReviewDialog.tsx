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
import { reviewCredential } from '@/lib/credentials/credential-actions';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export function CredentialReviewDialog({ credentialId }: { credentialId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState<'approve' | 'reject' | null>(null);

  const handleAction = async () => {
    if (mode === 'reject' && !reason.trim()) {
      toast.error('Rejection reason is required');
      return;
    }

    setIsPending(true);
    const result = await reviewCredential(credentialId, mode === 'approve', reason);
    setIsPending(false);

    if (result.ok) {
      toast.success(`Credential ${mode}d successfully`);
      setIsOpen(false);
      setReason('');
      setMode(null);
    } else {
      toast.error(result.error || 'Failed to review credential');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" className="text-green-600 hover:text-green-700 hover:bg-green-50" onClick={() => { setMode('approve'); setIsOpen(true); }}>
          Approve
        </Button>
        <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => { setMode('reject'); setIsOpen(true); }}>
          Reject
        </Button>
      </div>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === 'approve' ? 'Approve Credential' : 'Reject Credential'}</DialogTitle>
          <DialogDescription>
            {mode === 'approve' 
              ? 'Are you sure you want to approve this credential? This will contribute to the contractor\'s verified status.' 
              : 'Please provide a reason for rejecting this credential.'}
          </DialogDescription>
        </DialogHeader>

        {mode === 'reject' && (
          <div className="py-4">
            <Textarea
              placeholder="Rejection reason..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button 
            variant={mode === 'approve' ? 'default' : 'destructive'} 
            onClick={handleAction} 
            disabled={isPending}
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirm {mode === 'approve' ? 'Approval' : 'Rejection'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
