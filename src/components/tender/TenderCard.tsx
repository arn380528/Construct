import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TenderStatusBadge } from './TenderStatusBadge';
import { formatBudgetRange } from '@/lib/constants/format';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ImageIcon, MapPin, Calendar } from 'lucide-react';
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
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="space-y-1 min-w-0">
          <CardTitle className="text-base truncate">{displayTitle}</CardTitle>
          <p className="text-sm text-muted-foreground">{categoryName}</p>
        </div>
        <TenderStatusBadge status={status} />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          {city && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {city}
            </span>
          )}
          {(budgetMin != null || budgetMax != null) && (
            <span>{formatBudgetRange(budgetMin, budgetMax)}</span>
          )}
          <span className="flex items-center gap-1">
            <ImageIcon className="h-3 w-3" /> {photoCount} photo(s)
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {isDraft ? `Updated ${new Date(updatedAt).toLocaleDateString()}` : new Date(createdAt).toLocaleDateString()}
          </span>
        </div>

        <div className="flex gap-2">
          {isDraft ? (
            <Link
              href={`/client/tenders/${id}/edit`}
              className={cn(buttonVariants({ size: 'sm' }))}
            >
              Continue editing
            </Link>
          ) : (
            <Link
              href={`/client/tenders/${id}`}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
            >
              View
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
