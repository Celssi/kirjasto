'use client';

import { Box, Button } from '@chakra-ui/react';
import { ArrowDownUp, Check } from 'lucide-react';
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu';
import {
  CATALOG_SORT_LABELS,
  CATALOG_SORTS,
  type CatalogSort,
} from '@/lib/catalogSort';

interface CatalogSortSelectProps {
  sort: CatalogSort;
  onChange: (sort: CatalogSort) => void;
}

export function CatalogSortSelect({ sort, onChange }: CatalogSortSelectProps) {
  return (
    <MenuRoot>
      <MenuTrigger asChild>
        <Button
          size="xs"
          minH={{ base: '44px', md: '32px' }}
          variant="outline"
          borderRadius="full"
          bg="bg.panel"
          borderColor="blackAlpha.100"
          fontWeight="medium"
          px={3}
          aria-label={`Järjestä: ${CATALOG_SORT_LABELS[sort]}`}
          title="Järjestä"
        >
          <ArrowDownUp size={14} />
          {CATALOG_SORT_LABELS[sort]}
        </Button>
      </MenuTrigger>
      <MenuContent minW="11rem">
        {CATALOG_SORTS.map(option => (
          <MenuItem
            key={option}
            value={option}
            role="menuitemradio"
            aria-checked={sort === option}
            minH="44px"
            onClick={() => onChange(option)}
            fontWeight={sort === option ? 'semibold' : 'normal'}
          >
            {sort === option ? (
              <Check size={14} />
            ) : (
              <Box w="14px" flexShrink={0} />
            )}
            {CATALOG_SORT_LABELS[option]}
          </MenuItem>
        ))}
      </MenuContent>
    </MenuRoot>
  );
}
