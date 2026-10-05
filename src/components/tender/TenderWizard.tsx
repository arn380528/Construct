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
import { ChevronLeft, ChevronRight, Save } from 'lucide-react';
import type { FormSchema } from '@/lib/forms/schema-types';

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
      // Spread details fields at root level for the dynamic form
      ...(initialValues.details || {}),
    },
  });

  // Warn on leaving with unsaved changes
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

      // Separate details fields from basic fields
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
    // Save on every Next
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
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Stepper */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          {STEPS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => goToStep(i)}
              className={`${
                i === step
                  ? 'text-primary font-medium'
                  : i < step
                    ? 'text-foreground'
                    : 'text-muted-foreground'
              } transition-colors`}
            >
              {i + 1}. {label}
            </button>
          ))}
        </div>
        <Progress value={progress} className="h-1.5" />
      </div>

      {/* Step content */}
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
            formValues={{ ...formValues, details: (() => {
              const basicKeys = ['title', 'description', 'city', 'area', 'budget_min', 'budget_max', 'desired_start'];
              const d: Record<string, unknown> = {};
              for (const [k, v] of Object.entries(formValues)) {
                if (!basicKeys.includes(k)) d[k] = v;
              }
              return d;
            })() }}
            photos={photos}
            onGoToStep={goToStep}
          />
        )}

        {/* Navigation buttons */}
        <div className="flex items-center justify-between pt-6 mt-6 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={handlePrev}
            disabled={step === 0}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Back
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={handleSaveDraft}
              disabled={isSaving}
            >
              <Save className="h-4 w-4 mr-1" />
              {isSaving ? 'Saving...' : 'Save draft'}
            </Button>

            {step < STEPS.length - 1 && (
              <Button type="button" onClick={handleNext} disabled={isSaving}>
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
