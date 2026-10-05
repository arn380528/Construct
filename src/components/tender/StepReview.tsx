'use client';

import { DetailsSummary } from './DetailsSummary';
import { buildDetailsSchema } from '@/lib/forms/build-zod';
import { stripHiddenFields } from '@/lib/forms/visibility';
import { formatBudgetRange } from '@/lib/constants/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { FormSchema } from '@/lib/forms/schema-types';
import { EstimateSheet } from '@/app/client/tenders/[id]/edit/EstimateSheet';

interface StepReviewProps {
  tenderId: string;
  schema: FormSchema;
  categoryName: string;
  formValues: Record<string, unknown>;
  photos: string[];
  onGoToStep: (step: number) => void;
}

interface MissingField {
  label: string;
  step: number;
}

export function StepReview({ tenderId, schema, categoryName, formValues, photos, onGoToStep }: StepReviewProps) {
  // Run strict validation to find missing required fields
  const strictSchema = buildDetailsSchema(schema, { strict: true });
  const strippedDetails = stripHiddenFields(schema.fields, (formValues.details || {}) as Record<string, unknown>);
  const strictResult = strictSchema.safeParse(strippedDetails);

  const missingFields: MissingField[] = [];
  if (!strictResult.success) {
    for (const issue of strictResult.error.issues) {
      const fieldKey = issue.path[0] as string;
      const field = schema.fields.find((f) => f.key === fieldKey);
      missingFields.push({
        label: field?.label || fieldKey,
        step: 0, // Step 1 (details)
      });
    }
  }

  // Check basic fields
  if (!formValues.title || (formValues.title as string).trim() === '') {
    // Title is optional for drafts, but useful to note
  }

  const isReady = missingFields.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Review</h2>
        {isReady ? (
          <Badge className="gap-1">
            <CheckCircle2 className="h-3 w-3" /> Ready for estimate
          </Badge>
        ) : (
          <Badge variant="outline" className="gap-1">
            <AlertCircle className="h-3 w-3" /> {missingFields.length} field(s) missing
          </Badge>
        )}
      </div>

      {/* Missing fields */}
      {missingFields.length > 0 && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 dark:border-orange-900 dark:bg-orange-950/30 p-4 space-y-2">
          <p className="text-sm font-medium text-orange-800 dark:text-orange-200">Required fields missing:</p>
          <ul className="space-y-1">
            {missingFields.map((f) => (
              <li key={f.label} className="text-sm text-orange-700 dark:text-orange-300">
                <button
                  type="button"
                  className="underline hover:no-underline"
                  onClick={() => onGoToStep(f.step)}
                >
                  {f.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Summary sections */}
      <div className="space-y-4">
        <div className="rounded-lg border p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-sm">Work Details ({categoryName})</h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onGoToStep(0)}
            >
              Edit
            </Button>
          </div>
          <DetailsSummary
            schema={schema}
            details={(formValues.details || {}) as Record<string, unknown>}
          />
        </div>

        <div className="rounded-lg border p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-sm">Basic Information</h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onGoToStep(1)}
            >
              Edit
            </Button>
          </div>
          <dl className="space-y-3">
            <SummaryRow label="Title" value={(formValues.title as string) || '—'} />
            <SummaryRow label="Description" value={(formValues.description as string) || '—'} />
            <SummaryRow label="City" value={(formValues.city as string) || '—'} />
            <SummaryRow label="Area" value={(formValues.area as string) || '—'} />
            <SummaryRow
              label="Budget"
              value={formatBudgetRange(
                formValues.budget_min as number | null,
                formValues.budget_max as number | null
              )}
            />
            <SummaryRow label="Desired Start" value={(formValues.desired_start as string) || '—'} />
          </dl>
        </div>

        <div className="rounded-lg border p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-sm">Photos</h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onGoToStep(2)}
            >
              Edit
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">{photos.length} photo(s) uploaded</p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 pt-4 border-t">
        <Button type="submit" variant="outline">
          Save draft
        </Button>
        <EstimateSheet
          tenderId={tenderId}
          disabled={!isReady}
        />
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[1fr_1.5fr] gap-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}
