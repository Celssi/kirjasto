'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  HStack,
  Link,
  SimpleGrid,
  Text,
  VStack,
  useDisclosure,
} from '@chakra-ui/react';
import { ArrowLeft, Edit, Trash2 } from 'lucide-react';
import type { LibraryItem } from '@/types';
import { CategoryBadge } from '@/components/CategoryBadge';
import { CoverImage } from '@/components/CoverImage';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';

interface ItemViewerProps {
  item: LibraryItem;
  onEdit: () => void;
  onBack: () => void;
  onDelete?: () => Promise<void> | void;
  deleting?: boolean;
}

function Meta({ label, value }: { label: string; value?: string | number }) {
  if (value === undefined || value === '') return null;
  return (
    <Box>
      <Text
        fontSize="xs"
        color="gray.500"
        textTransform="uppercase"
        letterSpacing="wide"
      >
        {label}
      </Text>
      <Text mt={0.5}>{value}</Text>
    </Box>
  );
}

export default function ItemViewer({
  item,
  onEdit,
  onBack,
  onDelete,
  deleting = false,
}: ItemViewerProps) {
  const {
    open: isDeleteDialogOpen,
    onOpen: openDeleteDialog,
    onClose: closeDeleteDialog,
  } = useDisclosure();

  return (
    <Container maxW="5xl" py={{ base: 4, md: 8 }}>
      <Button variant="ghost" mb={5} onClick={onBack} borderRadius="full">
        <ArrowLeft size={16} />
        Takaisin
      </Button>

      <Box
        bg="white"
        borderRadius="3xl"
        overflow="hidden"
        shadow="sm"
        borderWidth="1px"
        borderColor="blackAlpha.50"
      >
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={0}>
          <Box
            bg="blackAlpha.50"
            p={{ base: 6, md: 10 }}
            display="flex"
            justifyContent="center"
          >
            <CoverImage
              src={item.coverUrl}
              alt={item.title}
              category={item.category}
              maxW={{ base: '220px', md: '280px' }}
            />
          </Box>
          <VStack align="start" gap={5} p={{ base: 6, md: 10 }}>
            <HStack gap={2} flexWrap="wrap">
              <CategoryBadge category={item.category} />
              {item.status === 'missing' && (
                <Text fontSize="sm" color="orange.600" fontWeight="medium">
                  Puuttuu hyllystä
                </Text>
              )}
            </HStack>
            <Box>
              <Heading size="xl" lineHeight="short">
                {item.title}
              </Heading>
              {item.creator && (
                <Text fontSize="lg" color="gray.600" mt={2}>
                  {item.creator}
                </Text>
              )}
            </Box>
            <SimpleGrid columns={2} gap={4} w="full">
              <Meta label="Alkuperäinen" value={item.originalTitle} />
              <Meta label="Vuosi" value={item.year} />
              <Meta
                label="Numero"
                value={item.seriesNumber ? `#${item.seriesNumber}` : undefined}
              />
              <Meta label="Hylly" value={item.shelfCode} />
            </SimpleGrid>
            {item.description && (
              <Text color="gray.700" whiteSpace="pre-wrap">
                {item.description}
              </Text>
            )}
            {item.notes && (
              <Box>
                <Text
                  fontSize="xs"
                  color="gray.500"
                  textTransform="uppercase"
                  letterSpacing="wide"
                >
                  Muistiinpanot
                </Text>
                <Text mt={1}>{item.notes}</Text>
              </Box>
            )}
            {item.externalUrl && (
              <Link
                href={item.externalUrl}
                target="_blank"
                color="teal.700"
                fontWeight="medium"
              >
                Avaa lähde
              </Link>
            )}
            <HStack gap={3} pt={2}>
              <Button onClick={onEdit} colorPalette="teal" borderRadius="full">
                <Edit size={16} />
                Muokkaa
              </Button>
              {onDelete && (
                <Button
                  variant="outline"
                  colorPalette="red"
                  borderRadius="full"
                  onClick={openDeleteDialog}
                >
                  <Trash2 size={16} />
                  Poista
                </Button>
              )}
            </HStack>
          </VStack>
        </SimpleGrid>
      </Box>

      <DialogRoot
        open={isDeleteDialogOpen}
        onOpenChange={e => !e.open && closeDeleteDialog()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Poista nimike</DialogTitle>
          </DialogHeader>
          <DialogBody>Haluatko poistaa nimikkeen {item.title}?</DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={closeDeleteDialog}>
              Peruuta
            </Button>
            <Button
              colorPalette="red"
              loading={deleting}
              onClick={async () => {
                await onDelete?.();
                closeDeleteDialog();
              }}
            >
              Poista
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </Container>
  );
}
