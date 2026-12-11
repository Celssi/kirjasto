'use client';

import { Box, Button } from '@chakra-ui/react';
import { Library, Check } from 'lucide-react';
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu';

interface ShelfFilterProps {
  shelfCodes: string[];
  selectedShelf: string;
  onChange: (shelf: string) => void;
}

export function ShelfFilter({
  shelfCodes,
  selectedShelf,
  onChange,
}: ShelfFilterProps) {
  const label = selectedShelf || 'Kaikki hyllyt';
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
          aria-label={`Hylly: ${label}`}
          title="Hylly"
        >
          <Library size={14} />
          {label}
        </Button>
      </MenuTrigger>
      <MenuContent minW="11rem" maxH="60vh" overflowY="auto">
        <MenuItem
          value=""
          role="menuitemradio"
          aria-checked={selectedShelf === ''}
          minH="44px"
          onClick={() => onChange('')}
          fontWeight={selectedShelf === '' ? 'semibold' : 'normal'}
        >
          {selectedShelf === '' ? (
            <Check size={14} />
          ) : (
            <Box w="14px" flexShrink={0} />
          )}
          Kaikki hyllyt
        </MenuItem>
        {shelfCodes.map(shelf => (
          <MenuItem
            key={shelf}
            value={shelf}
            role="menuitemradio"
            aria-checked={selectedShelf === shelf}
            minH="44px"
            onClick={() => onChange(shelf)}
            fontWeight={selectedShelf === shelf ? 'semibold' : 'normal'}
          >
            {selectedShelf === shelf ? (
              <Check size={14} />
            ) : (
              <Box w="14px" flexShrink={0} />
            )}
            {shelf}
          </MenuItem>
        ))}
      </MenuContent>
    </MenuRoot>
  );
}
