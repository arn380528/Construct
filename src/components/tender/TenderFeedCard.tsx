import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatBudgetRange } from '@/lib/constants/format';
import { Calendar, IndianRupee, MapPin, CheckCircle2, Image as ImageIcon } from 'lucide-react';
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
  clientRating,
  clientReviewCount = 0,
}: TenderFeedCardProps) {
  const displayTitle = title.trim() || 'Untitled job';
  const timeAgo = formatDistanceToNow(new Date(createdAt), { addSuffix: true });

  return (
    <Link href={`/contractor/tenders/${id}`} className="block group">
      <Card className="hover:border-primary/50 transition-colors">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-sm font-medium text-muted-foreground">{categoryIcon} {categoryName}</span>
                {hasMyBid && (
                  <Badge className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/10 gap-1 ml-2">
                    <CheckCircle2 className="h-3 w-3" /> Bid placed
                  </Badge>
                )}
              </div>
              <h3 className="text-lg font-semibold group-hover:text-primary transition-colors">{displayTitle}</h3>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs text-muted-foreground block mb-2">{timeAgo}</span>
              {clientRating !== undefined && clientRating !== null && (
                <div className="flex items-center justify-end gap-1 text-sm">
                  <span className="text-yellow-500 font-medium">★ {clientRating.toFixed(1)}</span>
                  <span className="text-muted-foreground text-xs">({clientReviewCount})</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground mt-4">
            {(city || area) && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0" />
                <span className="truncate max-w-[200px]">
                  {city}{city && area ? ', ' : ''}{area}
                </span>
              </span>
            )}
            
            {(budgetMin != null || budgetMax != null) && (
              <span className="flex items-center gap-1.5 font-medium text-foreground">
                <IndianRupee className="h-4 w-4 shrink-0" />
                {formatBudgetRange(budgetMin, budgetMax)}
              </span>
            )}
            
            {desiredStart && (
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0" />
                Start: {desiredStart}
              </span>
            )}

            {photoCount > 0 && (
              <span className="flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4 shrink-0" />
                {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
              </span>
            )}
          </div>

          <div className="mt-4 pt-4 border-t flex items-center justify-between text-sm">
            <span className={bidCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}>
              {bidCount === 0 ? 'Be the first to bid' : `${bidCount} bid${bidCount === 1 ? '' : 's'} so far`}
            </span>
            <span className="text-primary font-medium group-hover:underline">
              View details &rarr;
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
