'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { FormField } from '@/lib/forms/schema-types';
import type { UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form';

interface FieldRendererProps {
  field: FormField;
  register: UseFormRegister<Record<string, unknown>>;
  setValue: UseFormSetValue<Record<string, unknown>>;
  watch: UseFormWatch<Record<string, unknown>>;
  error?: string;
}

export function FieldRenderer({ field, register, setValue, watch, error }: FieldRendererProps) {
  const value = watch(field.key);

  const labelText = `${field.label}${field.required ? ' *' : ''}${field.unit ? ` (${field.unit})` : ''}`;

  switch (field.type) {
    case 'number':
      return (
        <div className="space-y-2">
          <Label htmlFor={field.key}>{labelText}</Label>
          <Input
            id={field.key}
            type="number"
            min={field.min}
            max={field.max}
            placeholder={field.placeholder || (field.unit ? `Enter value in ${field.unit}` : '')}
            {...register(field.key)}
          />
          {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      );

    case 'text':
      return (
        <div className="space-y-2">
          <Label htmlFor={field.key}>{labelText}</Label>
          <Input
            id={field.key}
            type="text"
            placeholder={field.placeholder}
            {...register(field.key)}
          />
          {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      );

    case 'textarea':
      return (
        <div className="space-y-2">
          <Label htmlFor={field.key}>{labelText}</Label>
          <Textarea
            id={field.key}
            placeholder={field.placeholder}
            rows={3}
            {...register(field.key)}
          />
          {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      );

    case 'select':
      return (
        <div className="space-y-2">
          <Label>{labelText}</Label>
          <Select
            value={(value as string) || ''}
            onValueChange={(v) => setValue(field.key, v, { shouldDirty: true })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      );

    case 'radio':
      return (
        <div className="space-y-2">
          <Label>{labelText}</Label>
          <RadioGroup
            value={(value as string) || ''}
            onValueChange={(v) => setValue(field.key, v, { shouldDirty: true })}
          >
            {field.options?.map((opt) => (
              <div key={opt.value} className="flex items-center space-x-2">
                <RadioGroupItem value={opt.value} id={`${field.key}-${opt.value}`} />
                <Label htmlFor={`${field.key}-${opt.value}`} className="font-normal">
                  {opt.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
          {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      );

    case 'multiselect': {
      const currentValues = (Array.isArray(value) ? value : []) as string[];
      return (
        <div className="space-y-2">
          <Label>{labelText}</Label>
          <div className="space-y-2">
            {field.options?.map((opt) => (
              <div key={opt.value} className="flex items-center space-x-2">
                <Checkbox
                  id={`${field.key}-${opt.value}`}
                  checked={currentValues.includes(opt.value)}
                  onCheckedChange={(checked) => {
                    const newValues = checked
                      ? [...currentValues, opt.value]
                      : currentValues.filter((v) => v !== opt.value);
                    setValue(field.key, newValues, { shouldDirty: true });
                  }}
                />
                <Label htmlFor={`${field.key}-${opt.value}`} className="font-normal">
                  {opt.label}
                </Label>
              </div>
            ))}
          </div>
          {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      );
    }

    case 'boolean':
      return (
        <div className="flex items-center space-x-2">
          <Checkbox
            id={field.key}
            checked={value === true || value === 'true'}
            onCheckedChange={(checked) => {
              setValue(field.key, checked === true, { shouldDirty: true });
            }}
          />
          <Label htmlFor={field.key} className="font-normal">
            {field.label}
          </Label>
          {error && <p className="text-sm text-destructive ml-6">{error}</p>}
        </div>
      );

    default:
      return null;
  }
}
