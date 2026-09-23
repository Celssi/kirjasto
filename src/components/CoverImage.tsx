'use client';

import { Box, Image, type BoxProps } from '@chakra-ui/react';
import { useState } from 'react';
import {
  CATEGORY_ASPECT,
  CATEGORY_PLACEHOLDER,
  isItemCategory,
} from '@/lib/categories';
import { CategoryIcon } from '@/components/CategoryIcon';

interface CoverImageProps {
  src?: string;
  alt: string;
  category?: string;
  ratio?: 'portrait' | 'square';
  w?: BoxProps['w'];
  h?: BoxProps['h'];
  maxW?: BoxProps['maxW'];
  radius?: string;
  className?: string;
}

export function CoverImage({
  src,
  alt,
  category,
  ratio,
  w,
  h,
  maxW,
  radius = 'xl',
  className,
}: CoverImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const resolvedRatio =
    ratio ??
    (category && isItemCategory(category)
      ? CATEGORY_ASPECT[category]
      : 'portrait');
  const placeholder =
    category && isItemCategory(category)
      ? CATEGORY_PLACEHOLDER[category]
      : '#0f766e';
  const aspect = resolvedRatio === 'square' ? '1 / 1' : '2 / 3';
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <Box
      className={className}
      w={w ?? 'full'}
      h={h}
      maxW={maxW}
      aspectRatio={h ? undefined : aspect}
      overflow="hidden"
      borderRadius={radius}
      bg={placeholder}
      color="white"
      position="relative"
      flexShrink={0}
    >
      {showImage ? (
        <Image
          src={src}
          alt={alt}
          w="full"
          h="full"
          objectFit="cover"
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <Box
          position="absolute"
          inset="0"
          display="flex"
          alignItems="center"
          justifyContent="center"
          opacity={0.92}
        >
          <CategoryIcon category={category ?? 'kirja'} size={h ? 18 : 36} />
        </Box>
      )}
    </Box>
  );
}
