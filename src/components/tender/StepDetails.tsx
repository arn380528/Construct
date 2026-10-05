'use client';

import { DynamicForm } from './DynamicForm';
import { getCategoryIcon } from '@/lib/constants/category-icons';
import type { FormSchema } from '@/lib/forms/schema-types';
import type { UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import { useMemo } from 'react';

interface StepDetailsProps {
  categoryName: string;
  categoryIcon: string | null;
  schema: FormSchema;
  register: UseFormRegister<Record<string, unknown>>;
  setValue: UseFormSetValue<Record<string, unknown>>;
  watch: UseFormWatch<Record<string, unknown>>;
  errors: Record<string, { message?: string }>;
}

export function StepDetails({
  categoryName,
  categoryIcon,
  schema,
  register,
  setValue,
  watch,
  errors,
}: StepDetailsProps) {
  // Resolve icon outside render via useMemo to avoid React Compiler's
  // "cannot create components during render" error.
  const Icon = useMemo(() => getCategoryIcon(categoryIcon), [categoryIcon]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Icon className="h-6 w-6 text-primary" />
        <h2 className="text-lg font-semibold">{categoryName} — Work Details</h2>
      </div>
      <DynamicForm
        schema={schema}
        register={register}
        setValue={setValue}
        watch={watch}
        errors={errors}
      />
    </div>
  );
}
