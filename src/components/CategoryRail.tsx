'use client';

import { Box, Button } from '@chakra-ui/react';
import { CircleAlert } from 'lucide-react';
import { ITEM_CATEGORIES } from '@/types';
import { CATEGORY_LABELS } from '@/lib/categories';
import { CategoryIcon } from '@/components/CategoryIcon';

interface CategoryRailProps {
  counts: Partial<Record<string, number>>;
  total: number;
  missingCount: number;
  selectedCategory: string;
  missingOnly: boolean;
  onSelectCategory: (category: string) => void;
  onToggleMissing: (missingOnly: boolean) => void;
}

export function CategoryRail({
  counts,
  total,
  missingCount,
  selectedCategory,
  missingOnly,
  onSelectCategory,
  onToggleMissing,
}: CategoryRailProps) {
  return (
    <Box
      className="category-rail"
      mb={5}
      role="group"
      aria-label="Suodata kategorian mukaan"
    >
      <Button
        size="sm"
        minH={{ base: '44px', md: '36px' }}
        aria-pressed={selectedCategory === ''}
        flexShrink={0}
        borderRadius="full"
        variant={selectedCategory === '' ? 'solid' : 'outline'}
        colorPalette="teal"
        onClick={() => onSelectCategory('')}
      >
        Kaikki {total}
      </Button>
      {ITEM_CATEGORIES.map(category => {
        const count = counts[category] ?? 0;
        if (count === 0) return null;
        const selected = selectedCategory === category;
        return (
          <Button
            key={category}
            size="sm"
            minH={{ base: '44px', md: '36px' }}
            aria-pressed={selected}
            flexShrink={0}
            borderRadius="full"
            variant={selected ? 'solid' : 'outline'}
            colorPalette="teal"
            onClick={() => onSelectCategory(category)}
          >
            <CategoryIcon category={category} size={14} />
            {CATEGORY_LABELS[category]} {count}
          </Button>
        );
      })}
      {missingCount > 0 && (
        <Button
          size="sm"
          minH={{ base: '44px', md: '36px' }}
          aria-pressed={missingOnly}
          flexShrink={0}
          borderRadius="full"
          variant={missingOnly ? 'solid' : 'outline'}
          colorPalette="orange"
          onClick={() => onToggleMissing(!missingOnly)}
        >
          <CircleAlert size={14} />
          Puuttuvat {missingCount}
        </Button>
      )}
    </Box>
  );
}
