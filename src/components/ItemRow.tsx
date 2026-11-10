'use client';

import { Box, Text } from '@chakra-ui/react';
import type { LibraryItem } from '@/types';
import { CATEGORY_SHORT, isItemCategory } from '@/lib/categories';
import { CoverImage } from '@/components/CoverImage';
import { SelectMark } from '@/components/SelectMark';
import { usePressSelect } from '@/hooks/usePressSelect';

interface ItemRowProps {
  item: LibraryItem;
  selecting?: boolean;
  selected?: boolean;
  onOpen: (item: LibraryItem) => void;
  onToggle?: (id: string) => void;
  onStartSelect?: (id: string) => void;
}

function itemMeta(item: LibraryItem): string {
  return [item.creator, item.year, item.seriesNumber]
    .filter(Boolean)
    .join(' · ');
}

export function ItemRow({
  item,
  selecting = false,
  selected = false,
  onOpen,
  onToggle,
  onStartSelect,
}: ItemRowProps) {
  const meta = itemMeta(item);
  const category = isItemCategory(item.category)
    ? CATEGORY_SHORT[item.category]
    : item.category;
  const press = usePressSelect({
    selecting,
    onOpen: () => onOpen(item),
    onToggle: () => onToggle?.(item.id),
    onStartSelect: () => onStartSelect?.(item.id),
  });

  return (
    <Box
      className={['item-row', selected && 'is-selected']
        .filter(Boolean)
        .join(' ')}
      asChild
    >
      <button
        type="button"
        aria-pressed={selecting ? selected : undefined}
        {...press}
      >
        {selecting && <SelectMark selected={selected} />}
        <CoverImage
          src={item.coverUrl}
          alt=""
          category={item.category}
          w="40px"
          h="56px"
          radius="md"
        />
        <Box minW="0" flex="1">
          <Text
            as="span"
            display="block"
            fontWeight="medium"
            fontSize="sm"
            truncate
          >
            {item.title}
          </Text>
          {meta ? (
            <Text
              as="span"
              display="block"
              fontSize="xs"
              color="gray.600"
              truncate
              mt={0.5}
            >
              {meta}
            </Text>
          ) : null}
        </Box>
        {item.status === 'missing' && (
          <Box
            bg="orange.700"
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
          as="span"
          fontSize="xs"
          color="gray.600"
          flexShrink={0}
          display={{ base: 'none', sm: 'block' }}
        >
          {category}
        </Text>
      </button>
    </Box>
  );
}
