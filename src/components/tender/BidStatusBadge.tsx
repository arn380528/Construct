import { StatusBadge } from '@/components/ui/status-badge';
import type { BidStatus } from '@/types/database';

export function BidStatusBadge({ status, className }: { status: BidStatus; className?: string }) {
  return <StatusBadge status={status} className={className} />;
}
