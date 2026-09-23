'use client';

import { HStack, IconButton } from '@chakra-ui/react';
import { LayoutGrid, List } from 'lucide-react';
import type { CatalogLayout } from '@/hooks/useCatalogLayout';

interface CatalogLayoutToggleProps {
  layout: CatalogLayout;
  onChange: (layout: CatalogLayout) => void;
}

export function CatalogLayoutToggle({
  layout,
  onChange,
}: CatalogLayoutToggleProps) {
  return (
    <HStack
      gap={0}
      bg="white"
      borderRadius="full"
      borderWidth="1px"
      borderColor="blackAlpha.100"
      p={0.5}
    >
      <IconButton
        size="xs"
        variant={layout === 'grid' ? 'solid' : 'ghost'}
        colorPalette="teal"
        aria-label="Ruudukko"
        title="Ruudukko"
        borderRadius="full"
        onClick={() => onChange('grid')}
      >
        <LayoutGrid size={15} />
      </IconButton>
      <IconButton
        size="xs"
        variant={layout === 'rows' ? 'solid' : 'ghost'}
        colorPalette="teal"
        aria-label="Lista"
        title="Lista"
        borderRadius="full"
        onClick={() => onChange('rows')}
      >
        <List size={15} />
      </IconButton>
    </HStack>
  );
}
