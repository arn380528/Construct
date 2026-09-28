'use server';

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { buildDetailsSchema } from '@/lib/forms/build-zod';
import type { FormSchema } from '@/lib/forms/schema-types';
import { TENDER_PHOTOS_BUCKET, MAX_PHOTOS } from '@/lib/storage/tender-photos';

type ActionResult = { ok: true } | { ok: false; error: string };

// ---- createDraftTender ----
export async function createDraftTender(
  categorySlug: string
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Not authenticated' };

  // Look up the category by slug
  const { data: category, error: catError } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', categorySlug)
    .eq('is_active', true)
    .single();

  if (catError || !category) return { ok: false, error: 'Invalid category' };

  // Insert draft tender (RLS enforces client_id = auth.uid() and role = client)
  const { data: tender, error: insertError } = await supabase
    .from('tenders')
    .insert({
      client_id: user.id,
      category_id: category.id,
      status: 'draft',
      title: '',
    })
    .select('id')
    .single();

  if (insertError || !tender) {
    return { ok: false, error: insertError?.message || 'Failed to create tender' };
  }

  revalidatePath('/client/tenders');
  redirect(`/client/tenders/${tender.id}/edit`);
}

// ---- saveTenderDraft ----
const basicFieldsSchema = z.object({
  title: z.string().max(120, 'Title must be at most 120 characters').optional(),
  description: z.string().max(2000, 'Description must be at most 2000 characters').optional(),
  city: z.string().max(60).optional(),
  area: z.string().max(100).optional(),
  budget_min: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : Number(v)),
    z.number().min(0).optional()
  ),
  budget_max: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : Number(v)),
    z.number().min(0).optional()
  ),
  desired_start: z.string().optional(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export async function saveTenderDraft(
  tenderId: string,
  input: z.infer<typeof basicFieldsSchema>
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Not authenticated' };

  // Validate basic fields
  const parsed = basicFieldsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join(', ') };
  }

  const data = parsed.data;

  // Validate budget range
  if (data.budget_min != null && data.budget_max != null && data.budget_max < data.budget_min) {
    return { ok: false, error: 'Maximum budget must be ≥ minimum budget' };
  }

  // If details are provided, validate against the category schema
  if (data.details && Object.keys(data.details).length > 0) {
    // Get the tender's category schema
    const { data: tender } = await supabase
      .from('tenders')
      .select('category_id')
      .eq('id', tenderId)
      .single();

    if (tender) {
      const { data: category } = await supabase
        .from('categories')
        .select('form_schema')
        .eq('id', tender.category_id)
        .single();

      if (category?.form_schema) {
        const formSchema = category.form_schema as unknown as FormSchema;
        const detailsSchema = buildDetailsSchema(formSchema, { strict: false });
        const detailsParsed = detailsSchema.safeParse(data.details);
        if (!detailsParsed.success) {
          return { ok: false, error: detailsParsed.error.issues.map((i) => i.message).join(', ') };
        }
        data.details = detailsParsed.data as Record<string, unknown>;
      }
    }
  }

  // Update the tender (RLS + status = 'draft' check in the WHERE clause)
  const { error: updateError } = await supabase
    .from('tenders')
    .update({
      title: data.title ?? '',
      description: data.description,
      city: data.city,
      area: data.area,
      budget_min: data.budget_min,
      budget_max: data.budget_max,
      desired_start: data.desired_start,
      details: data.details ?? {},
    })
    .eq('id', tenderId)
    .eq('status', 'draft');

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  revalidatePath('/client/tenders');
  revalidatePath(`/client/tenders/${tenderId}`);
  return { ok: true };
}

// ---- updateTenderPhotos ----
export async function updateTenderPhotos(
  tenderId: string,
  paths: string[]
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Not authenticated' };

  // Validate all paths start with the tender ID
  for (const path of paths) {
    if (!path.startsWith(`${tenderId}/`)) {
      return { ok: false, error: `Invalid photo path: ${path}` };
    }
  }

  if (paths.length > MAX_PHOTOS) {
    return { ok: false, error: `Maximum ${MAX_PHOTOS} photos allowed` };
  }

  const { error: updateError } = await supabase
    .from('tenders')
    .update({ photos: paths })
    .eq('id', tenderId)
    .eq('status', 'draft');

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  revalidatePath(`/client/tenders/${tenderId}`);
  return { ok: true };
}

// ---- deleteDraftTender ----
export async function deleteDraftTender(tenderId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Not authenticated' };

  // List and remove all photos from storage
  const { data: files } = await supabase.storage
    .from(TENDER_PHOTOS_BUCKET)
    .list(tenderId);

  if (files && files.length > 0) {
    const filePaths = files.map((f) => `${tenderId}/${f.name}`);
    await supabase.storage.from(TENDER_PHOTOS_BUCKET).remove(filePaths);
  }

  // Delete the tender row (RLS + status = 'draft' in policy handles auth)
  const { error: deleteError } = await supabase
    .from('tenders')
    .delete()
    .eq('id', tenderId)
    .eq('status', 'draft');

  if (deleteError) {
    return { ok: false, error: deleteError.message };
  }

  revalidatePath('/client/tenders');
  redirect('/client/tenders');
}
