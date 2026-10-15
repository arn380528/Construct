'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { saveTenderDraft } from '@/app/client/tenders/actions';
import { StepDetails } from './StepDetails';
import { StepBasics } from './StepBasics';
import { StepPhotos } from './StepPhotos';
import { StepReview } from './StepReview';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Save, Check } from 'lucide-react';
import type { FormSchema } from '@/lib/forms/schema-types';
import { cn } from '@/lib/utils';

const STEPS = ['Work Details', 'Basics', 'Photos', 'Review'] as const;

interface TenderWizardProps {
  tenderId: string;
  categoryName: string;
  categoryIcon: string | null;
  formSchema: FormSchema;
  initialValues: {
    title?: string;
    description?: string;
    city?: string;
    area?: string;
    budget_min?: number;
    budget_max?: number;
    desired_start?: string;
    details?: Record<string, unknown>;
    photos?: string[];
  };
  signedUrls: Record<string, string>;
}

export function TenderWizard({
  tenderId,
  categoryName,
  categoryIcon,
  formSchema,
  initialValues,
  signedUrls,
}: TenderWizardProps) {
  const [step, setStep] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [photos, setPhotos] = useState<string[]>(initialValues.photos || []);

  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<Record<string, unknown>>({
    defaultValues: {
      title: initialValues.title || '',
      description: initialValues.description || '',
      city: initialValues.city || '',
      area: initialValues.area || '',
      budget_min: initialValues.budget_min ?? '',
      budget_max: initialValues.budget_max ?? '',
      desired_start: initialValues.desired_start || '',
      ...(initialValues.details || {}),
    },
  });

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const save = useCallback(
    async (values: Record<string, unknown>) => {
      setIsSaving(true);

      const basicKeys = ['title', 'description', 'city', 'area', 'budget_min', 'budget_max', 'desired_start'];
      const details: Record<string, unknown> = {};
      const basics: Record<string, unknown> = {};

      for (const [key, val] of Object.entries(values)) {
        if (basicKeys.includes(key)) {
          basics[key] = val;
        } else {
          details[key] = val;
        }
      }

      const result = await saveTenderDraft(tenderId, {
        ...basics,
        details,
      } as Parameters<typeof saveTenderDraft>[1]);

      setIsSaving(false);

      if (result.ok) {
        toast.success('Draft saved');
      } else {
        toast.error(result.error);
      }
    },
    [tenderId]
  );

  const goToStep = (s: number) => {
    if (s >= 0 && s < STEPS.length) {
      setStep(s);
    }
  };

  const handleNext = handleSubmit(async (values) => {
    await save(values);
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    }
  });

  const handlePrev = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleSaveDraft = handleSubmit(save);
  const formValues = watch();
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-24 sm:pb-8">
      {/* Stepper Header */}
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-2 text-xs">
          {STEPS.map((label, i) => {
            const isCurrent = i === step;
            const isCompleted = i < step;

            return (
              <button
                key={label}
                type="button"
                onClick={() => goToStep(i)}
                className={cn(
                  'flex items-center gap-2 p-2 rounded-lg text-left transition-colors',
                  isCurrent
                    ? 'bg-accent/10 text-accent font-semibold'
                    : isCompleted
                      ? 'text-foreground hover:bg-muted/60'
                      : 'text-muted-foreground opacity-60'
                )}
              >
                <div
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                    isCurrent
                      ? 'bg-accent text-accent-foreground'
                      : isCompleted
                        ? 'bg-emerald-600 text-white dark:bg-emerald-500'
                        : 'bg-muted text-muted-foreground'
                  )}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : i + 1}
                </div>
                <span className="hidden sm:inline truncate">{label}</span>
              </button>
            );
          })}
        </div>
        <Progress value={progress} className="h-1.5 bg-muted" />
      </div>

      {/* Step Content */}
      <form onSubmit={handleSaveDraft}>
        {step === 0 && (
          <StepDetails
            categoryName={categoryName}
            categoryIcon={categoryIcon}
            schema={formSchema}
            register={register}
            setValue={setValue}
            watch={watch}
            errors={errors as Record<string, { message?: string }>}
          />
        )}

        {step === 1 && (
          <StepBasics
            categoryName={categoryName}
            register={register}
            setValue={setValue}
            watch={watch}
            errors={errors as Record<string, { message?: string }>}
          />
        )}

        {step === 2 && (
          <StepPhotos
            tenderId={tenderId}
            existingPhotos={photos}
            signedUrls={signedUrls}
            onPhotosChange={setPhotos}
          />
        )}

        {step === 3 && (
          <StepReview
            tenderId={tenderId}
            schema={formSchema}
            categoryName={categoryName}
            formValues={{
              ...formValues,
              details: (() => {
                const basicKeys = ['title', 'description', 'city', 'area', 'budget_min', 'budget_max', 'desired_start'];
                const d: Record<string, unknown> = {};
                for (const [k, v] of Object.entries(formValues)) {
                  if (!basicKeys.includes(k)) d[k] = v;
                }
                return d;
              })(),
            }}
            photos={photos}
            onGoToStep={goToStep}
          />
        )}

        {/* Sticky Mobile / Desktop Action Bar */}
        <div className="fixed sm:static bottom-0 left-0 right-0 z-20 bg-background/95 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none border-t border-border sm:border-0 p-4 sm:p-0 sm:pt-6 sm:mt-8 flex items-center justify-between gap-3 shadow-lg sm:shadow-none">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrev}
            disabled={step === 0}
            className="h-9 px-3 gap-1"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSaveDraft}
              disabled={isSaving}
              className="h-9 px-3 text-muted-foreground hover:text-foreground gap-1.5"
            >
              <Save className="h-4 w-4" />
              <span className="hidden sm:inline">{isSaving ? 'Saving...' : 'Save draft'}</span>
            </Button>

            {step < STEPS.length - 1 ? (
              <Button
                type="button"
                size="sm"
                onClick={handleNext}
                disabled={isSaving}
                className="h-9 px-4 gap-1.5"
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
        </div>
      </form>
    </div>
  );
}
