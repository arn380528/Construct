import { Badge } from '@/components/ui/badge';
import type { TenderStatus } from '@/types/database';

const statusConfig: Record<TenderStatus, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  draft: { label: 'Draft', variant: 'outline' },
  published: { label: 'Published', variant: 'default' },
  awarded: { label: 'Awarded', variant: 'default' },
  in_progress: { label: 'In Progress', variant: 'secondary' },
  completed: { label: 'Completed', variant: 'default' },
  cancelled: { label: 'Cancelled', variant: 'outline' },
};

interface TenderStatusBadgeProps {
  status: TenderStatus;
}

export function TenderStatusBadge({ status }: TenderStatusBadgeProps) {
  const config = statusConfig[status] || { label: status, variant: 'outline' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
