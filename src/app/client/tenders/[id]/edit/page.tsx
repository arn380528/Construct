import { createClient } from '@/lib/supabase/server';
import { notFound, redirect } from 'next/navigation';
import { TenderWizard } from '@/components/tender/TenderWizard';
import type { FormSchema } from '@/lib/forms/schema-types';
import { TENDER_PHOTOS_BUCKET } from '@/lib/storage/tender-photos';

export default async function EditTenderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // Fetch the tender with its category
  const { data: tender, error } = await supabase
    .from('tenders')
    .select('*, categories(name, icon, form_schema)')
    .eq('id', id)
    .single();

  if (error || !tender) {
    notFound();
  }

  // Redirect to detail page if not a draft
  if (tender.status !== 'draft') {
    redirect(`/client/tenders/${id}`);
  }

  const category = tender.categories as unknown as {
    name: string;
    icon: string | null;
    form_schema: FormSchema;
  };

  // Generate signed URLs for existing photos
  const signedUrls: Record<string, string> = {};
  if (tender.photos && tender.photos.length > 0) {
    const { data: urls } = await supabase.storage
      .from(TENDER_PHOTOS_BUCKET)
      .createSignedUrls(tender.photos, 3600);

    if (urls) {
      for (const urlObj of urls) {
        if (urlObj.signedUrl && urlObj.path) {
          signedUrls[urlObj.path] = urlObj.signedUrl;
        }
      }
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Edit Tender</h1>
        <p className="text-muted-foreground">{category.name}</p>
      </div>
      <TenderWizard
        tenderId={id}
        categoryName={category.name}
        categoryIcon={category.icon}
        formSchema={category.form_schema}
        initialValues={{
          title: tender.title || '',
          description: tender.description || '',
          city: tender.city || '',
          area: tender.area || '',
          budget_min: tender.budget_min ?? undefined,
          budget_max: tender.budget_max ?? undefined,
          desired_start: tender.desired_start || '',
          details: (tender.details || {}) as Record<string, unknown>,
          photos: tender.photos || [],
        }}
        signedUrls={signedUrls}
      />
    </div>
  );
}
