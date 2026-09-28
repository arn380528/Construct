import { createClient } from '@/lib/supabase/server';
import { CategoryPickerClient } from './CategoryPickerClient';

export default async function NewTenderPage() {
  const supabase = await createClient();

  const { data: categories } = await supabase
    .from('categories')
    .select('id, slug, name, icon')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Tender</h1>
        <p className="text-muted-foreground">
          Choose a work category to get started.
        </p>
      </div>
      <CategoryPickerClient categories={categories || []} />
    </div>
  );
}
