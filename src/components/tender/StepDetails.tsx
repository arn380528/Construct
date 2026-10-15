'use client';

import { DynamicForm } from './DynamicForm';
import { getCategoryIcon } from '@/lib/constants/category-icons';
import type { FormSchema } from '@/lib/forms/schema-types';
import type { UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form';
import React from 'react';

interface StepDetailsProps {
  categoryName: string;
  categoryIcon: string | null;
  schema: FormSchema;
  register: UseFormRegister<Record<string, unknown>>;
  setValue: UseFormSetValue<Record<string, unknown>>;
  watch: UseFormWatch<Record<string, unknown>>;
  errors: Record<string, { message?: string }>;
}

function CategoryIcon({ iconName, className }: { iconName: string | null; className?: string }) {
  return React.createElement(getCategoryIcon(iconName), { className });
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
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <CategoryIcon iconName={categoryIcon} className="h-6 w-6 text-primary" />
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
