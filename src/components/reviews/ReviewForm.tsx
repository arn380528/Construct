'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { RatingStars } from './RatingStars';
import { submitReview } from '@/lib/reviews/review-actions';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface ReviewFormProps {
  tenderId: string;
  revieweeId: string;
  revieweeName: string;
  returnUrl: string;
}

export function ReviewForm({ tenderId, revieweeId, revieweeName, returnUrl }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    setIsSubmitting(true);
    const result = await submitReview(tenderId, revieweeId, rating, comment);
    setIsSubmitting(false);

    if (result.ok) {
      toast.success('Review submitted successfully!');
      router.push(returnUrl);
    } else {
      toast.error(result.error || 'Failed to submit review');
    }
  };

  return (
    <Card className="max-w-xl mx-auto mt-8">
      <CardHeader>
        <CardTitle>Leave a Review</CardTitle>
        <CardDescription>
          Rate your experience working with {revieweeName} on this project.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Rating</label>
            <RatingStars rating={rating} onRatingChange={setRating} />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Comment (Optional)</label>
            <Textarea
              placeholder="How was your experience?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={1000}
              rows={4}
            />
            <div className="text-xs text-muted-foreground text-right">
              {comment.length} / 1000
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => router.push(returnUrl)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || rating === 0}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Review
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
