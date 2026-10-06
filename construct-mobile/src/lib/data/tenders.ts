import { z } from 'zod';
import { supabase } from '../supabase/client';
import { buildDetailsSchema } from '../forms/build-zod';
import type { FormSchema } from '../forms/schema-types';

export const TENDER_PHOTOS_BUCKET = 'tender-photos';
export const MAX_PHOTOS = 10;

type ActionResult = { ok: true } | { ok: false; error: string };

export async function createDraftTender(
  categorySlug: string
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not authenticated' };

  const { data: category, error: catError } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', categorySlug)
    .eq('is_active', true)
    .single();

  if (catError || !category) return { ok: false, error: 'Invalid category' };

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

  return { ok: true, id: tender.id };
}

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
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not authenticated' };

  const parsed = basicFieldsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join(', ') };
  }

  const data = parsed.data;

  if (data.budget_min != null && data.budget_max != null && data.budget_max < data.budget_min) {
    return { ok: false, error: 'Maximum budget must be ≥ minimum budget' };
  }

  if (data.details && Object.keys(data.details).length > 0) {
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

  return { ok: true };
}

export async function updateTenderPhotos(
  tenderId: string,
  paths: string[]
): Promise<ActionResult> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not authenticated' };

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

  return { ok: true };
}

export async function deleteDraftTender(tenderId: string): Promise<ActionResult> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not authenticated' };

  const { data: files } = await supabase.storage
    .from(TENDER_PHOTOS_BUCKET)
    .list(tenderId);

  if (files && files.length > 0) {
    const filePaths = files.map((f) => `${tenderId}/${f.name}`);
    await supabase.storage.from(TENDER_PHOTOS_BUCKET).remove(filePaths);
  }

  const { error: deleteError } = await supabase
    .from('tenders')
    .delete()
    .eq('id', tenderId)
    .eq('status', 'draft');

  if (deleteError) {
    return { ok: false, error: deleteError.message };
  }

  return { ok: true };
}

export async function publishTender(tenderId: string, estimate_range: [number, number] | null): Promise<ActionResult> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not authenticated' };

  const { error } = await supabase
    .from('tenders')
    .update({ 
      status: 'open',
      published_at: new Date().toISOString(),
      estimate_range: estimate_range ? `[${estimate_range[0]},${estimate_range[1]})` : null 
    } as any)
    .eq('id', tenderId)
    .eq('status', 'draft');
    
  if (error) {
    return { ok: false, error: error.message };
  }
  
  return { ok: true };
}
