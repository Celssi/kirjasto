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
      role="group"
      aria-label="Näkymä"
      gap={0}
      bg="bg.panel"
      borderRadius="full"
      borderWidth="1px"
      borderColor="blackAlpha.100"
      p={0.5}
    >
      <IconButton
        size="xs"
        minW={{ base: '44px', md: '32px' }}
        minH={{ base: '44px', md: '32px' }}
        aria-pressed={layout === 'grid'}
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
        minW={{ base: '44px', md: '32px' }}
        minH={{ base: '44px', md: '32px' }}
        aria-pressed={layout === 'rows'}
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
