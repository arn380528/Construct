import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { DetailsSummary } from '@/components/tender/DetailsSummary';
import { TenderStatusBadge } from '@/components/tender/TenderStatusBadge';
import { formatBudgetRange } from '@/lib/constants/format';
import { TENDER_PHOTOS_BUCKET } from '@/lib/storage/tender-photos';
import { DeleteDraftButton } from './DeleteDraftButton';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Calendar, IndianRupee } from 'lucide-react';
import Link from 'next/link';
import type { FormSchema } from '@/lib/forms/schema-types';
import type { TenderStatus } from '@/types/database';

export default async function TenderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: tender, error } = await supabase
    .from('tenders')
    .select('*, categories(name, icon, form_schema)')
    .eq('id', id)
    .single();

  if (error || !tender) {
    notFound();
  }

  const category = tender.categories as unknown as {
    name: string;
    icon: string | null;
    form_schema: FormSchema;
  };

  // Generate signed URLs for photos
  const photoUrls: string[] = [];
  if (tender.photos && tender.photos.length > 0) {
    const { data: urls } = await supabase.storage
      .from(TENDER_PHOTOS_BUCKET)
      .createSignedUrls(tender.photos, 3600);
    if (urls) {
      for (const urlObj of urls) {
        if (urlObj.signedUrl) photoUrls.push(urlObj.signedUrl);
      }
    }
  }

  const isDraft = tender.status === 'draft';
  const displayTitle = tender.title?.trim() || 'Untitled draft';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold tracking-tight">{displayTitle}</h1>
          <TenderStatusBadge status={tender.status as TenderStatus} />
        </div>
        <p className="text-muted-foreground">{category.name}</p>
      </div>

      {/* Meta info */}
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        {tender.city && (
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4" /> {tender.city}{tender.area ? `, ${tender.area}` : ''}
          </span>
        )}
        {(tender.budget_min != null || tender.budget_max != null) && (
          <span className="flex items-center gap-1">
            <IndianRupee className="h-4 w-4" />
            {formatBudgetRange(tender.budget_min, tender.budget_max)}
          </span>
        )}
        {tender.desired_start && (
          <span className="flex items-center gap-1">
            <Calendar className="h-4 w-4" /> Start: {tender.desired_start}
          </span>
        )}
      </div>

      {/* Description */}
      {tender.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{tender.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Photos */}
      {photoUrls.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Photos ({photoUrls.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {photoUrls.map((url, i) => (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="aspect-square rounded-lg overflow-hidden border bg-muted block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Photo ${i + 1}`}
                    className="w-full h-full object-cover hover:scale-105 transition-transform"
                  />
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Work Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Work Details</CardTitle>
        </CardHeader>
        <CardContent>
          <DetailsSummary
            schema={category.form_schema}
            details={(tender.details || {}) as Record<string, unknown>}
          />
        </CardContent>
      </Card>

      {/* Action bar */}
      <div className="flex gap-3 pt-4 border-t">
        {isDraft ? (
          <>
            <Link
              href={`/client/tenders/${id}/edit`}
              className={cn(buttonVariants())}
            >
              Edit
            </Link>
            <DeleteDraftButton tenderId={id} />
            <button
              type="button"
              disabled
              className={cn(buttonVariants({ variant: 'outline' }), 'opacity-60 cursor-not-allowed')}
            >
              Get AI estimate (Week 3)
            </button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Editing is locked after publishing.
          </p>
        )}
      </div>
    </div>
  );
}
