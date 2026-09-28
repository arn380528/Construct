'use client';

import { FieldRenderer } from './FieldRenderer';
import { isFieldVisible } from '@/lib/forms/visibility';
import type { FormSchema } from '@/lib/forms/schema-types';
import type { UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form';

interface DynamicFormProps {
  schema: FormSchema;
  register: UseFormRegister<Record<string, unknown>>;
  setValue: UseFormSetValue<Record<string, unknown>>;
  watch: UseFormWatch<Record<string, unknown>>;
  errors: Record<string, { message?: string }>;
}

export function DynamicForm({ schema, register, setValue, watch, errors }: DynamicFormProps) {
  const values = watch();

  return (
    <div className="space-y-4">
      {schema.fields.map((field) => {
        if (!isFieldVisible(field, values)) return null;

        return (
          <FieldRenderer
            key={field.key}
            field={field}
            register={register}
            setValue={setValue}
            watch={watch}
            error={errors[field.key]?.message}
          />
        );
      })}
    </div>
  );
}
