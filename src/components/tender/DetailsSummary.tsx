'use client';

import type { FormSchema } from '@/lib/forms/schema-types';
import { isFieldVisible } from '@/lib/forms/visibility';

interface DetailsSummaryProps {
  schema: FormSchema;
  details: Record<string, unknown>;
}

export function DetailsSummary({ schema, details }: DetailsSummaryProps) {
  if (!schema.fields || schema.fields.length === 0) {
    return <p className="text-muted-foreground text-sm">No category-specific details.</p>;
  }

  return (
    <dl className="space-y-3">
      {schema.fields.map((field) => {
        if (!isFieldVisible(field, details)) return null;

        const rawValue = details[field.key];
        if (rawValue === undefined || rawValue === null || rawValue === '') return null;

        let displayValue: string;

        if (field.type === 'boolean') {
          displayValue = rawValue === true || rawValue === 'true' ? 'Yes' : 'No';
        } else if (field.type === 'multiselect' && Array.isArray(rawValue)) {
          displayValue = rawValue
            .map((v) => {
              const opt = field.options?.find((o) => o.value === v);
              return opt?.label || String(v);
            })
            .join(', ');
        } else if ((field.type === 'select' || field.type === 'radio') && field.options) {
          const opt = field.options.find((o) => o.value === rawValue);
          displayValue = opt?.label || String(rawValue);
        } else {
          displayValue = String(rawValue);
          if (field.unit) {
            displayValue = `${displayValue} ${field.unit}`;
          }
        }

        return (
          <div key={field.key} className="grid grid-cols-[1fr_1.5fr] gap-2">
            <dt className="text-sm text-muted-foreground">{field.label}</dt>
            <dd className="text-sm font-medium">{displayValue}</dd>
          </div>
        );
      })}
    </dl>
  );
}
