import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TenderStatusBadge } from './TenderStatusBadge';
import { formatBudgetRange } from '@/lib/constants/format';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ImageIcon, MapPin, Calendar, IndianRupee } from 'lucide-react';
import type { TenderStatus } from '@/types/database';

interface TenderCardProps {
  id: string;
  title: string;
  categoryName: string;
  city: string | null;
  status: TenderStatus;
  budgetMin: number | null;
  budgetMax: number | null;
  photoCount: number;
  createdAt: string;
  updatedAt: string;
}

export function TenderCard({
  id,
  title,
  categoryName,
  city,
  status,
  budgetMin,
  budgetMax,
  photoCount,
  createdAt,
  updatedAt,
}: TenderCardProps) {
  const displayTitle = title?.trim() || 'Untitled draft';
  const isDraft = status === 'draft';

  return (
    <Card className="transition-colors hover:border-accent/40 hover:bg-muted/10">
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <div className="space-y-1 min-w-0 flex-1">
          <CardTitle className="text-base font-semibold truncate text-foreground">
            {displayTitle}
          </CardTitle>
          <p className="text-xs font-medium text-muted-foreground">{categoryName}</p>
        </div>
        <TenderStatusBadge status={status} className="shrink-0" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          {city && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" /> {city}
            </span>
          )}
          {(budgetMin != null || budgetMax != null) && (
            <span className="flex items-center gap-1 font-semibold text-foreground tabular-nums">
              <IndianRupee className="h-3 w-3 shrink-0" />
              {formatBudgetRange(budgetMin, budgetMax)}
            </span>
          )}
          <span className="flex items-center gap-1 tabular-nums">
            <ImageIcon className="h-3.5 w-3.5 shrink-0" /> {photoCount} photo{photoCount === 1 ? '' : 's'}
          </span>
          <span className="flex items-center gap-1 tabular-nums">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            {isDraft
              ? `Updated ${new Date(updatedAt).toLocaleDateString()}`
              : new Date(createdAt).toLocaleDateString()}
          </span>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-border">
          {isDraft ? (
            <Link
              href={`/client/tenders/${id}/edit`}
              className={cn(buttonVariants({ size: 'sm', className: 'h-8 text-xs' }))}
            >
              Continue editing
            </Link>
          ) : (
            <Link
              href={`/client/tenders/${id}`}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm', className: 'h-8 text-xs' }))}
            >
              View Tender
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
