'use client';

import { Box, Button, Flex, IconButton, Text } from '@chakra-ui/react';
import { Trash2, X } from 'lucide-react';
import { useId } from 'react';
import {
  deleteConfirmTitle,
  selectedCountLabel,
} from '@/hooks/useCatalogSelection';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';

interface SelectionBarProps {
  count: number;
  deleting: boolean;
  confirmOpen: boolean;
  onConfirmOpenChange: (open: boolean) => void;
  onClear: () => void;
  onDelete: () => Promise<void>;
}

export function SelectionBar({
  count,
  deleting,
  confirmOpen,
  onConfirmOpenChange,
  onClear,
  onDelete,
}: SelectionBarProps) {
  const titleId = useId();
  return (
    <>
      <Box
        position="fixed"
        left="50%"
        bottom={{ base: 3, md: 5 }}
        transform="translateX(-50%)"
        zIndex={90}
        w="calc(100% - 1.5rem)"
        maxW="lg"
        pb="env(safe-area-inset-bottom)"
      >
        <Flex
          bg="bg.panel"
          color="gray.900"
          borderRadius="full"
          borderWidth="1px"
          borderColor="blackAlpha.100"
          px={2}
          py={1.5}
          align="center"
          gap={2}
          shadow="lg"
        >
          <IconButton
            variant="ghost"
            size="sm"
            minW="44px"
            minH="44px"
            borderRadius="full"
            aria-label="Peruuta valinta"
            onClick={onClear}
            disabled={deleting}
          >
            <X size={18} />
          </IconButton>
          <Text flex="1" fontWeight="medium" fontSize="sm" aria-live="polite">
            {selectedCountLabel(count)}
          </Text>
          <Button
            colorPalette="red"
            size="sm"
            minH="44px"
            px={4}
            borderRadius="full"
            aria-haspopup="dialog"
            disabled={count === 0 || deleting}
            onClick={() => onConfirmOpenChange(true)}
          >
            <Trash2 size={16} />
            Poista
          </Button>
        </Flex>
      </Box>

      <DialogRoot
        open={confirmOpen}
        onOpenChange={event => {
          if (!event.open && !deleting) onConfirmOpenChange(false);
        }}
      >
        <DialogContent aria-labelledby={titleId}>
          <DialogHeader>
            <DialogTitle id={titleId}>{deleteConfirmTitle(count)}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {count === 1
              ? 'Haluatko poistaa valitun nimikkeen pysyvästi?'
              : 'Haluatko poistaa valitut nimikkeet pysyvästi?'}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              minH="44px"
              onClick={() => onConfirmOpenChange(false)}
              disabled={deleting}
            >
              Peruuta
            </Button>
            <Button
              colorPalette="red"
              minH="44px"
              loading={deleting}
              onClick={() => void onDelete()}
            >
              Poista
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  );
}
