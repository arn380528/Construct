import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type StatusType =
  // Tender statuses
  | 'draft'
  | 'published'
  | 'awarded'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  // Bid statuses
  | 'submitted'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  // Milestone statuses
  | 'created'
  | 'funded'
  | 'proof_submitted'
  | 'approved'
  | 'disputed'
  // Verification statuses
  | 'verified'
  | 'pending'
  | 'unverified'
  | 'not_verified'
  | string;

interface StatusConfig {
  label: string;
  variant: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'info' | 'destructive' | 'neutral' | 'accent';
}

const statusMap: Record<string, StatusConfig> = {
  // Tender
  draft: { label: 'Draft', variant: 'neutral' },
  published: { label: 'Published', variant: 'info' },
  awarded: { label: 'Awarded', variant: 'accent' },
  in_progress: { label: 'In Progress', variant: 'warning' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },

  // Bid
  submitted: { label: 'Submitted', variant: 'info' },
  accepted: { label: 'Accepted', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  withdrawn: { label: 'Withdrawn', variant: 'neutral' },

  // Milestone
  created: { label: 'Created', variant: 'neutral' },
  funded: { label: 'Funded', variant: 'info' },
  proof_submitted: { label: 'Proof Submitted', variant: 'warning' },
  approved: { label: 'Approved', variant: 'success' },
  disputed: { label: 'Disputed', variant: 'destructive' },

  // Verification
  verified: { label: 'Verified', variant: 'success' },
  pending: { label: 'Pending Review', variant: 'warning' },
  not_verified: { label: 'Not Verified', variant: 'neutral' },
  unverified: { label: 'Unverified', variant: 'neutral' },
};

interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const normalized = status.toLowerCase();
  const config = statusMap[normalized] || {
    label: label || status.replace(/_/g, ' '),
    variant: 'neutral' as const,
  };

  return (
    <Badge
      variant={config.variant}
      className={cn('capitalize text-xs font-medium', className)}
    >
      {label || config.label}
    </Badge>
  );
}
