'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CITIES } from '@/lib/constants/cities';
import type { UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form';

interface StepBasicsProps {
  categoryName: string;
  register: UseFormRegister<Record<string, unknown>>;
  setValue: UseFormSetValue<Record<string, unknown>>;
  watch: UseFormWatch<Record<string, unknown>>;
  errors: Record<string, { message?: string }>;
}

export function StepBasics({ categoryName, register, setValue, watch, errors }: StepBasicsProps) {
  const city = watch('city') as string | undefined;
  const description = (watch('description') as string) || '';

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Basic Information</h2>

      {/* Title */}
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          placeholder={`${categoryName} work in ${city || 'your city'}`}
          {...register('title')}
        />
        {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Textarea
          id="description"
          placeholder="Describe what you need..."
          rows={4}
          maxLength={2000}
          {...register('description')}
        />
        <p className="text-xs text-muted-foreground text-right">{description.length}/2000</p>
        {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
      </div>

      {/* City */}
      <div className="space-y-2">
        <Label>City</Label>
        <Select
          value={CITIES.includes(city as (typeof CITIES)[number]) ? (city as string) : city ? 'Other' : ''}
          onValueChange={(v) => {
            if (v === 'Other') {
              setValue('city', '', { shouldDirty: true });
            } else {
              setValue('city', v, { shouldDirty: true });
            }
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select city" />
          </SelectTrigger>
          <SelectContent>
            {CITIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(!CITIES.includes(city as (typeof CITIES)[number]) && city !== undefined) && (
          <Input
            placeholder="Enter your city"
            value={city || ''}
            onChange={(e) => setValue('city', e.target.value, { shouldDirty: true })}
          />
        )}
        {errors.city && <p className="text-sm text-destructive">{errors.city.message}</p>}
      </div>

      {/* Area / Locality */}
      <div className="space-y-2">
        <Label htmlFor="area">Area / Locality</Label>
        <Input
          id="area"
          placeholder="e.g. Dharampeth, Sitabuldi"
          {...register('area')}
        />
      </div>

      {/* Budget Range */}
      <div className="space-y-2">
        <Label>Budget Range (optional)</Label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Input
              type="number"
              placeholder="₹ Min"
              min={0}
              {...register('budget_min')}
            />
          </div>
          <div>
            <Input
              type="number"
              placeholder="₹ Max"
              min={0}
              {...register('budget_max')}
            />
          </div>
        </div>
        {errors.budget_min && <p className="text-sm text-destructive">{errors.budget_min.message}</p>}
        {errors.budget_max && <p className="text-sm text-destructive">{errors.budget_max.message}</p>}
      </div>

      {/* Desired Start Date */}
      <div className="space-y-2">
        <Label htmlFor="desired_start">Desired Start Date</Label>
        <Input
          id="desired_start"
          type="date"
          min={new Date().toISOString().split('T')[0]}
          {...register('desired_start')}
        />
      </div>
    </div>
  );
}
