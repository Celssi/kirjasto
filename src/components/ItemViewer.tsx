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
import { useId } from 'react';
import { ArrowLeft, Edit, Trash2 } from 'lucide-react';
import type { LibraryItem } from '@/types';
import { findOtherSeriesParts, seriesLabel } from '@/lib/series';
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
  /** Kaikki kirjaston nimikkeet, joista samassa sarjassa olevat osat poimitaan. */
  catalog?: LibraryItem[];
  onEdit: () => void;
  onBack: () => void;
  onDelete?: () => Promise<void> | void;
  deleting?: boolean;
  onOpenItem?: (item: LibraryItem) => void;
}

function Meta({ label, value }: { label: string; value?: string | number }) {
  if (value === undefined || value === '') return null;
  return (
    <Box>
      <Text
        fontSize="xs"
        color="gray.600"
        textTransform="uppercase"
        letterSpacing="wide"
      >
        {label}
      </Text>
      <Text mt={0.5}>{value}</Text>
    </Box>
  );
}

function SeriesPart({
  part,
  onOpen,
}: {
  part: LibraryItem;
  onOpen?: (item: LibraryItem) => void;
}) {
  const series = seriesLabel(part);
  const label = (
    <Box>
      <Text>{part.title}</Text>
      {series && (
        <Text fontSize="xs" color="gray.600">
          {series}
        </Text>
      )}
    </Box>
  );
  if (!onOpen) return label;
  return (
    <Button
      variant="ghost"
      size="sm"
      height="auto"
      px={2}
      py={1}
      minH="44px"
      justifyContent="flex-start"
      fontWeight="normal"
      onClick={() => onOpen(part)}
    >
      {label}
    </Button>
  );
}

export default function ItemViewer({
  item,
  catalog = [],
  onEdit,
  onBack,
  onDelete,
  deleting = false,
  onOpenItem,
}: ItemViewerProps) {
  const {
    open: isDeleteDialogOpen,
    onOpen: openDeleteDialog,
    onClose: closeDeleteDialog,
  } = useDisclosure();
  const deleteTitleId = useId();
  const otherParts = findOtherSeriesParts(catalog, item);
  const currentSeries = seriesLabel(item);

  return (
    <Container maxW="5xl" py={{ base: 4, md: 8 }}>
      <Button
        variant="ghost"
        mb={5}
        minH="44px"
        onClick={onBack}
        borderRadius="full"
      >
        <ArrowLeft size={16} />
        Takaisin
      </Button>

      <Box
        bg="bg.panel"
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
              alt={`Kansikuva: ${item.title}`}
              category={item.category}
              maxW={{ base: '220px', md: '280px' }}
            />
          </Box>
          <VStack align="start" gap={5} p={{ base: 6, md: 10 }}>
            <HStack gap={2} flexWrap="wrap">
              <CategoryBadge category={item.category} />
              {item.status === 'missing' && (
                <Text fontSize="sm" color="orange.700" fontWeight="medium">
                  Puuttuu hyllystä
                </Text>
              )}
            </HStack>
            <Box>
              <Heading as="h1" size="xl" lineHeight="short">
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
              <Meta label="Numero" value={currentSeries} />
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
                  color="gray.600"
                  textTransform="uppercase"
                  letterSpacing="wide"
                >
                  Muistiinpanot
                </Text>
                <Text mt={1}>{item.notes}</Text>
              </Box>
            )}
            {otherParts.length > 0 && (
              <Box w="full">
                <Text
                  fontSize="xs"
                  color="gray.600"
                  textTransform="uppercase"
                  letterSpacing="wide"
                >
                  Muut osat
                </Text>
                <VStack align="stretch" gap={1} mt={1}>
                  {otherParts.map(part => (
                    <SeriesPart key={part.id} part={part} onOpen={onOpenItem} />
                  ))}
                </VStack>
              </Box>
            )}
            {item.externalUrl && (
              <Link
                href={item.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                color="teal.700"
                fontWeight="medium"
                minH="44px"
                display="inline-flex"
                alignItems="center"
              >
                Avaa lähde
                <Box as="span" srOnly>
                  {' '}
                  (avautuu uuteen välilehteen)
                </Box>
              </Link>
            )}
            <HStack gap={3} pt={2}>
              <Button
                onClick={onEdit}
                colorPalette="teal"
                borderRadius="full"
                minH="44px"
              >
                <Edit size={16} />
                Muokkaa
              </Button>
              {onDelete && (
                <Button
                  variant="outline"
                  colorPalette="red"
                  borderRadius="full"
                  minH="44px"
                  aria-haspopup="dialog"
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
        <DialogContent aria-labelledby={deleteTitleId}>
          <DialogHeader>
            <DialogTitle id={deleteTitleId}>Poista nimike</DialogTitle>
          </DialogHeader>
          <DialogBody>Haluatko poistaa nimikkeen {item.title}?</DialogBody>
          <DialogFooter>
            <Button variant="outline" minH="44px" onClick={closeDeleteDialog}>
              Peruuta
            </Button>
            <Button
              colorPalette="red"
              minH="44px"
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
