'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { approveMilestone, rejectMilestone } from '@/lib/escrow/escrow-actions';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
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

interface ApproveRejectPanelProps {
  milestoneId: string;
  proofUrls: string[];
}

export function ApproveRejectPanel({ milestoneId, proofUrls }: ApproveRejectPanelProps) {
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [isApproveOpen, setIsApproveOpen] = useState(false);

  const handleApprove = async (e: React.MouseEvent) => {
    e.preventDefault();
    setIsApproving(true);
    const result = await approveMilestone(milestoneId);
    setIsApproving(false);

    if (result.ok) {
      toast.success('Milestone approved and funds released!');
      setIsApproveOpen(false);
    } else {
      toast.error(result.error || 'Failed to approve milestone');
    }
  };

  const handleReject = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error('Rejection reason is required.');
      return;
    }

    setIsRejecting(true);
    const result = await rejectMilestone(milestoneId, reason);
    setIsRejecting(false);

    if (result.ok) {
      toast.success('Milestone rejected. The contractor has been notified.');
      setIsRejectOpen(false);
      setReason('');
    } else {
      toast.error(result.error || 'Failed to reject milestone');
    }
  };

  return (
    <div className="space-y-4 border rounded-md p-4 bg-muted/30">
      <h3 className="font-medium text-sm">Review Submitted Proof</h3>
      
      {proofUrls.length > 0 ? (
        <div className="flex flex-wrap gap-4">
          {proofUrls.map((url, i) => (
            <a
              key={i}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="relative w-32 h-32 border rounded overflow-hidden block hover:opacity-90 transition-opacity"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Proof ${i + 1}`} className="w-full h-full object-cover" />
            </a>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No photos attached.</p>
      )}

      <div className="flex justify-end gap-3 pt-4">
        <AlertDialog open={isRejectOpen} onOpenChange={setIsRejectOpen}>
          {/* @ts-expect-error - asChild is a valid Radix property */}
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50">
              Reject
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reject Milestone Proof</AlertDialogTitle>
              <AlertDialogDescription>
                Provide a reason for rejection. The contractor will see this and can resubmit their proof.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <Textarea
                placeholder="What needs to be fixed or completed?"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isRejecting}>Cancel</AlertDialogCancel>
              <Button variant="destructive" onClick={handleReject} disabled={isRejecting || !reason.trim()}>
                {isRejecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Reject
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={isApproveOpen} onOpenChange={setIsApproveOpen}>
          {/* @ts-expect-error - asChild is a valid Radix property */}
          <AlertDialogTrigger asChild>
            <Button>Approve & Release Funds</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Approve Milestone</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure? This will release the escrowed funds to the contractor&apos;s wallet. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isApproving}>Cancel</AlertDialogCancel>
              <Button onClick={handleApprove} disabled={isApproving}>
                {isApproving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Approve
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
