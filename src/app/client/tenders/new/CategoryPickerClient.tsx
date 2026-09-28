'use client';

import { CategoryCard } from '@/components/tender/CategoryCard';
import { createDraftTender } from '@/app/client/tenders/actions';
import { toast } from 'sonner';

interface CategoryPickerClientProps {
  categories: Array<{
    id: string;
    slug: string;
    name: string;
    icon: string | null;
  }>;
}

export function CategoryPickerClient({ categories }: CategoryPickerClientProps) {
  const handleClick = async (slug: string) => {
    const result = await createDraftTender(slug);
    // If redirect doesn't fire (should only happen on error)
    if (!result.ok) {
      toast.error(result.error);
    }
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((cat) => (
        <CategoryCard
          key={cat.id}
          slug={cat.slug}
          name={cat.name}
          iconName={cat.icon}
          onClick={handleClick}
        />
      ))}
    </div>
  );
}
