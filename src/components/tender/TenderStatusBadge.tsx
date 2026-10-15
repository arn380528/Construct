import { StatusBadge } from '@/components/ui/status-badge';
import type { TenderStatus } from '@/types/database';

interface TenderStatusBadgeProps {
  status: TenderStatus;
  className?: string;
}

export function TenderStatusBadge({ status, className }: TenderStatusBadgeProps) {
  return <StatusBadge status={status} className={className} />;
}
