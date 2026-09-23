'use client';

import { Box } from '@chakra-ui/react';
import { Check } from 'lucide-react';

export function SelectMark({
  selected,
  overlay,
}: {
  selected: boolean;
  overlay?: boolean;
}) {
  return (
    <Box
      position={overlay ? 'absolute' : 'relative'}
      top={overlay ? 2 : undefined}
      right={overlay ? 2 : undefined}
      w="22px"
      h="22px"
      borderRadius="full"
      borderWidth="2px"
      borderColor={selected ? 'teal.600' : overlay ? 'white' : 'blackAlpha.300'}
      bg={selected ? 'teal.600' : overlay ? 'blackAlpha.500' : 'white'}
      color="white"
      display="flex"
      alignItems="center"
      justifyContent="center"
      pointerEvents="none"
      flexShrink={0}
    >
      {selected ? <Check size={12} strokeWidth={3} /> : null}
    </Box>
  );
}
