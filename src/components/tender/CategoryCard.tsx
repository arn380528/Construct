'use client';

import { getCategoryIcon } from '@/lib/constants/category-icons';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { useState, useMemo } from 'react';

interface CategoryCardProps {
  slug: string;
  name: string;
  iconName: string | null;
  onClick: (slug: string) => void;
}

export function CategoryCard({ slug, name, iconName, onClick }: CategoryCardProps) {
  const [isPending, setIsPending] = useState(false);
  // Resolve icon outside render via useMemo to avoid React Compiler's
  // "cannot create components during render" error.
  const Icon = useMemo(() => getCategoryIcon(iconName), [iconName]);

  const handleClick = () => {
    setIsPending(true);
    onClick(slug);
  };

  return (
    <Card
      className={`cursor-pointer transition-all hover:shadow-md hover:border-primary/50 ${
        isPending ? 'opacity-60 pointer-events-none' : ''
      }`}
      onClick={handleClick}
    >
      <CardHeader className="flex flex-row items-center gap-3 pb-2">
        {isPending ? (
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        ) : (
          <Icon className="h-6 w-6 text-primary" />
        )}
        <CardTitle className="text-base">{name}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          {isPending ? 'Creating draft...' : 'Click to start'}
        </p>
      </CardContent>
    </Card>
  );
}
