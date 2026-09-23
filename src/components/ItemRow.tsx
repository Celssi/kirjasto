'use client';

import { Box, Text } from '@chakra-ui/react';
import type { LibraryItem } from '@/types';
import { CATEGORY_SHORT, isItemCategory } from '@/lib/categories';
import { CoverImage } from '@/components/CoverImage';

interface ItemRowProps {
  item: LibraryItem;
  onOpen: (item: LibraryItem) => void;
}

function itemMeta(item: LibraryItem): string {
  return [item.creator, item.year, item.seriesNumber]
    .filter(Boolean)
    .join(' · ');
}

export function ItemRow({ item, onOpen }: ItemRowProps) {
  const meta = itemMeta(item);
  const category = isItemCategory(item.category)
    ? CATEGORY_SHORT[item.category]
    : item.category;

  return (
    <Box className="item-row" asChild>
      <button type="button" onClick={() => onOpen(item)}>
        <CoverImage
          src={item.coverUrl}
          alt={item.title}
          category={item.category}
          w="40px"
          h="56px"
          radius="md"
        />
        <Box minW="0" flex="1">
          <Text fontWeight="medium" fontSize="sm" truncate>
            {item.title}
          </Text>
          {meta ? (
            <Text fontSize="xs" color="gray.500" truncate mt={0.5}>
              {meta}
            </Text>
          ) : null}
        </Box>
        {item.status === 'missing' && (
          <Box
            bg="orange.500"
            color="white"
            fontSize="2xs"
            fontWeight="semibold"
            px={2}
            py={0.5}
            borderRadius="full"
            flexShrink={0}
          >
            Puuttuu
          </Box>
        )}
        <Text
          fontSize="xs"
          color="gray.400"
          flexShrink={0}
          display={{ base: 'none', sm: 'block' }}
        >
          {category}
        </Text>
      </button>
    </Box>
  );
}
