'use client';

import { Box, Image } from '@chakra-ui/react';
import { BookOpen } from 'lucide-react';

interface CoverImageProps {
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = {
  sm: { w: '56px', h: '80px' },
  md: { w: '88px', h: '128px' },
  lg: { w: '180px', h: '260px' },
};

export function CoverImage({ src, alt, size = 'md' }: CoverImageProps) {
  const dims = SIZES[size];

  if (!src) {
    return (
      <Box
        w={dims.w}
        h={dims.h}
        bg="teal.50"
        color="teal.600"
        borderRadius="md"
        display="flex"
        alignItems="center"
        justifyContent="center"
        flexShrink={0}
      >
        <BookOpen size={size === 'lg' ? 40 : 22} />
      </Box>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      w={dims.w}
      h={dims.h}
      objectFit="cover"
      borderRadius="md"
      flexShrink={0}
      bg="gray.100"
    />
  );
}
