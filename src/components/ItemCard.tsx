'use client';

import { Box, Text } from '@chakra-ui/react';
import type { LibraryItem } from '@/types';
import { seriesLabel } from '@/lib/series';
import { CoverImage } from '@/components/CoverImage';
import { SelectMark } from '@/components/SelectMark';
import { usePressSelect } from '@/hooks/usePressSelect';

interface ItemCardProps {
  item: LibraryItem;
  selecting?: boolean;
  selected?: boolean;
  onOpen: (item: LibraryItem) => void;
  onToggle?: (id: string) => void;
  onStartSelect?: (id: string) => void;
}

export function ItemCard({
  item,
  selecting = false,
  selected = false,
  onOpen,
  onToggle,
  onStartSelect,
}: ItemCardProps) {
  const series = seriesLabel(item);
  const press = usePressSelect({
    selecting,
    onOpen: () => onOpen(item),
    onToggle: () => onToggle?.(item.id),
    onStartSelect: () => onStartSelect?.(item.id),
  });

  return (
    <Box
      className={[
        'item-card',
        selecting && 'is-selecting',
        selected && 'is-selected',
      ]
        .filter(Boolean)
        .join(' ')}
      asChild
    >
      <button
        type="button"
        aria-pressed={selecting ? selected : undefined}
        {...press}
      >
        <Box className="item-card-cover" position="relative" borderRadius="xl">
          <CoverImage
            src={item.coverUrl}
            alt=""
            category={item.category}
            ratio="portrait"
          />
          {item.status === 'missing' && (
            <Box
              position="absolute"
              top={2}
              left={2}
              bg="orange.700"
              color="white"
              fontSize="2xs"
              fontWeight="semibold"
              px={2}
              py={0.5}
              borderRadius="full"
              letterSpacing="wide"
            >
              Puuttuu
            </Box>
          )}
          {selecting && <SelectMark selected={selected} overlay />}
        </Box>
        <Text
          as="span"
          display="block"
          mt={2}
          fontWeight="medium"
          fontSize="sm"
          lineClamp={2}
          lineHeight="short"
        >
          {item.title}
        </Text>
        {(item.creator || item.year) && (
          <Text
            as="span"
            display="block"
            fontSize="xs"
            color="gray.600"
            lineClamp={1}
            mt={0.5}
          >
            {[item.creator, item.year].filter(Boolean).join(' · ')}
          </Text>
        )}
        {series && (
          <Text
            as="span"
            display="block"
            fontSize="xs"
            color="gray.600"
            lineClamp={1}
            mt={0.5}
          >
            {series}
          </Text>
        )}
      </button>
    </Box>
  );
}
