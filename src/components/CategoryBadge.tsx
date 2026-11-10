'use client';

import { Badge } from '@chakra-ui/react';
import { CATEGORY_COLORS, categoryShortLabel } from '@/lib/categories';
import { isItemCategory } from '@/lib/categories';

export function CategoryBadge({ category }: { category: string }) {
  const palette = isItemCategory(category) ? CATEGORY_COLORS[category] : 'gray';

  return (
    <Badge colorPalette={palette} variant="subtle" borderRadius="full" px={2.5}>
      {categoryShortLabel(category)}
    </Badge>
  );
}
