'use client';

import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RatingStarsProps {
  rating: number;
  max?: number;
  onRatingChange?: (rating: number) => void;
  readonly?: boolean;
}

export function RatingStars({ rating, max = 5, onRatingChange, readonly = false }: RatingStarsProps) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: max }).map((_, i) => {
        const starValue = i + 1;
        const isFilled = starValue <= rating;
        
        return (
          <button
            key={i}
            type="button"
            onClick={() => !readonly && onRatingChange?.(starValue)}
            disabled={readonly}
            className={cn(
              'p-0.5 transition-colors',
              readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110',
              isFilled ? 'text-yellow-500' : 'text-gray-300'
            )}
          >
            <Star className={cn('h-6 w-6', isFilled && 'fill-current')} />
          </button>
        );
      })}
    </div>
  );
}
