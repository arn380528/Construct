import React from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatBudgetRange } from '@/lib/constants/format';
import { getCategoryIcon } from '@/lib/constants/category-icons';
import { Calendar, IndianRupee, MapPin, CheckCircle2, Image as ImageIcon, Star } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface TenderFeedCardProps {
  id: string;
  title: string;
  categoryName: string;
  categoryIcon: string | null;
  city: string | null;
  area: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  desiredStart: string | null;
  photoCount: number;
  bidCount: number;
  hasMyBid: boolean;
  createdAt: string;
  clientName?: string | null;
  clientVerified?: boolean;
  clientRating?: number | null;
  clientReviewCount?: number;
}

export function TenderFeedCard({
  id,
  title,
  categoryName,
  categoryIcon,
  city,
  area,
  budgetMin,
  budgetMax,
  desiredStart,
  photoCount,
  bidCount,
  hasMyBid,
  createdAt,
  clientName,
  clientVerified,
  clientRating,
  clientReviewCount = 0,
}: TenderFeedCardProps) {
  const displayTitle = title.trim() || 'Untitled job';
  const timeAgo = formatDistanceToNow(new Date(createdAt), { addSuffix: true });

  return (
    <Link href={`/contractor/tenders/${id}`} className="block group">
      <Card className="transition-colors hover:border-accent/40 hover:bg-muted/10">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  {React.createElement(getCategoryIcon(categoryIcon), {
                    className: 'h-3.5 w-3.5 text-accent shrink-0',
                  })}
                  <span>{categoryName}</span>
                </span>
                {clientName && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    &bull; Posted by <strong className="text-foreground font-medium">{clientName}</strong>
                    {clientVerified && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1 py-0.2 rounded font-medium">
                        ✓ Verified
                      </span>
                    )}
                  </span>
                )}
                {hasMyBid && (
                  <Badge variant="accent" className="gap-1 text-[11px] py-0 h-4">
                    <CheckCircle2 className="h-3 w-3" /> Bid placed
                  </Badge>
                )}
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-foreground group-hover:text-accent transition-colors line-clamp-2">
                {displayTitle}
              </h3>
            </div>

            <div className="text-right shrink-0">
              <span className="text-xs text-muted-foreground block mb-1 tabular-nums">{timeAgo}</span>
              {clientRating !== undefined && clientRating !== null && (
                <div className="flex items-center justify-end gap-1 text-xs">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  <span className="font-semibold text-foreground tabular-nums">{clientRating.toFixed(1)}</span>
                  <span className="text-muted-foreground tabular-nums">({clientReviewCount})</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground mt-4">
            {(city || area) && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate max-w-[200px]">
                  {city}{city && area ? ', ' : ''}{area}
                </span>
              </span>
            )}

            {(budgetMin != null || budgetMax != null) && (
              <span className="flex items-center gap-1 font-semibold text-foreground tabular-nums">
                <IndianRupee className="h-3.5 w-3.5 shrink-0" />
                {formatBudgetRange(budgetMin, budgetMax)}
              </span>
            )}

            {desiredStart && (
              <span className="flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                Start: {desiredStart}
              </span>
            )}

            {photoCount > 0 && (
              <span className="flex items-center gap-1.5 tabular-nums">
                <ImageIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
              </span>
            )}
          </div>

          <div className="mt-4 pt-3.5 border-t border-border flex items-center justify-between text-xs">
            <span className={bidCount > 0 ? 'text-foreground font-medium tabular-nums' : 'text-muted-foreground'}>
              {bidCount === 0 ? 'Be the first to bid' : `${bidCount} bid${bidCount === 1 ? '' : 's'} so far`}
            </span>
            <span className="text-accent font-medium group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
              View details &rarr;
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
