'use client';

import { Box, Button, HStack, Spinner, Text, VStack } from '@chakra-ui/react';
import { Plus, ScanBarcode } from 'lucide-react';
import { useId, useReducer } from 'react';
import type { BarcodeLookup, ItemDraft, LibraryItem } from '@/types';
import { getAllItems } from '@/lib/firestore';
import { countLabel } from '@/lib/categories';
import { fetchBarcodeLookup, BarcodeLookupError } from '@/lib/barcodeClient';
import { findLibraryMatches } from '@/lib/matching';
import { BarcodeScannerView } from '@/components/BarcodeScannerView';
import { CoverImage } from '@/components/CoverImage';
import { CategoryBadge } from '@/components/CategoryBadge';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogCloseTrigger,
} from '@/components/ui/dialog';

interface BarcodeSearchDialogProps {
  open: boolean;
  onClose: () => void;
  onOpenItem: (item: LibraryItem) => void;
  onAddDraft: (draft: ItemDraft) => void;
}

type Phase =
  | { kind: 'scanning'; attempt: number }
  | { kind: 'loading'; code: string; attempt: number }
  | {
      kind: 'result';
      code: string;
      attempt: number;
      lookup: BarcodeLookup | null;
      matches: LibraryItem[];
      error: string | null;
    };

type PhaseAction =
  | { type: 'scan' }
  | { type: 'load'; code: string }
  | {
      type: 'resolve';
      code: string;
      lookup: BarcodeLookup | null;
      matches: LibraryItem[];
      error: string | null;
    };

function phaseReducer(phase: Phase, action: PhaseAction): Phase {
  switch (action.type) {
    case 'scan':
      return { kind: 'scanning', attempt: phase.attempt + 1 };
    case 'load':
      return { kind: 'loading', code: action.code, attempt: phase.attempt };
    case 'resolve':
      if (phase.kind !== 'loading' || phase.code !== action.code) return phase;
      return {
        kind: 'result',
        code: action.code,
        attempt: phase.attempt,
        lookup: action.lookup,
        matches: action.matches,
        error: action.error,
      };
    default:
      return phase;
  }
}

function toDraft(code: string, lookup: BarcodeLookup | null): ItemDraft {
  if (!lookup) return { barcode: code };
  return {
    barcode: code,
    category: lookup.category,
    title: lookup.title,
    creator: lookup.creator,
    year: lookup.year,
    originalTitle: lookup.originalTitle,
    coverUrl: lookup.coverUrl,
    externalUrl: lookup.externalUrl,
    description: lookup.description,
  };
}

function MatchRow({
  item,
  onOpen,
}: {
  item: LibraryItem;
  onOpen: (item: LibraryItem) => void;
}) {
  return (
    <Box asChild w="full">
      <button type="button" className="scan-match" onClick={() => onOpen(item)}>
        <HStack gap={3} align="center">
          <Box w="48px" flexShrink={0}>
            <CoverImage
              src={item.coverUrl}
              alt=""
              category={item.category}
              ratio="portrait"
              radius="md"
            />
          </Box>
          <VStack align="start" gap={1} minW={0} flex={1}>
            <Text fontWeight="medium" lineClamp={2}>
              {item.title}
            </Text>
            {item.creator && (
              <Text fontSize="sm" color="gray.600" lineClamp={1}>
                {item.creator}
              </Text>
            )}
            <HStack gap={2}>
              <CategoryBadge category={item.category} />
              {item.status === 'missing' && (
                <Text fontSize="xs" color="orange.700" fontWeight="medium">
                  Puuttuu hyllystä
                </Text>
              )}
            </HStack>
          </VStack>
        </HStack>
      </button>
    </Box>
  );
}

function LookupPreview({ lookup }: { lookup: BarcodeLookup }) {
  return (
    <HStack
      gap={4}
      align="start"
      w="full"
      bg="blackAlpha.50"
      borderRadius="2xl"
      p={4}
    >
      <Box w="84px" flexShrink={0}>
        <CoverImage
          src={lookup.coverUrl}
          alt={lookup.title}
          category={lookup.category}
          ratio="portrait"
          radius="lg"
        />
      </Box>
      <VStack align="start" gap={1} minW={0}>
        {lookup.category && <CategoryBadge category={lookup.category} />}
        <Text fontWeight="semibold" fontSize="lg" lineHeight="short">
          {lookup.title}
        </Text>
        {(lookup.creator || lookup.year) && (
          <Text fontSize="sm" color="gray.600">
            {[lookup.creator, lookup.year].filter(Boolean).join(' · ')}
          </Text>
        )}
        <Text fontSize="xs" color="gray.600">
          Lähde: {lookup.source}
        </Text>
      </VStack>
    </HStack>
  );
}

function ScanResult({
  phase,
  onOpenItem,
  onAddDraft,
  onScanAgain,
}: {
  phase: Extract<Phase, { kind: 'result' }>;
  onOpenItem: (item: LibraryItem) => void;
  onAddDraft: (draft: ItemDraft) => void;
  onScanAgain: () => void;
}) {
  const { code, lookup, matches, error } = phase;
  const owned = matches.length > 0;
  const draft = toDraft(code, lookup);
  const addLabel = owned
    ? 'Lisää silti uutena'
    : lookup
      ? 'Lisää kirjastoon'
      : 'Lisää käsin';

  return (
    <VStack gap={5} align="stretch">
      <Text fontSize="xs" color="gray.600" letterSpacing="wide">
        Viivakoodi {code}
      </Text>

      {owned && (
        <VStack align="stretch" gap={3}>
          <Text fontWeight="semibold" color="teal.700">
            {matches.length === 1
              ? 'Löytyy jo kirjastosta'
              : `Kirjastosta löytyi ${countLabel(matches.length, 'osuma', 'osumaa')}`}
          </Text>
          {matches.map(item => (
            <MatchRow key={item.id} item={item} onOpen={onOpenItem} />
          ))}
        </VStack>
      )}

      {!owned && lookup && (
        <VStack align="stretch" gap={3}>
          <Text fontWeight="semibold">Ei vielä kirjastossa</Text>
          <LookupPreview lookup={lookup} />
        </VStack>
      )}

      {!owned && !lookup && (
        <Box
          bg={error ? 'red.50' : 'blackAlpha.50'}
          borderRadius="2xl"
          p={5}
          role={error ? 'alert' : 'status'}
        >
          <Text fontWeight="semibold" mb={1}>
            {error ? 'Haku epäonnistui' : 'Tietoja ei löytynyt'}
          </Text>
          <Text fontSize="sm" color="gray.600">
            {error ??
              'Viivakoodilla ei löytynyt julkaisua. Voit lisätä nimikkeen käsin, viivakoodi tallentuu mukaan.'}
          </Text>
        </Box>
      )}

      <HStack gap={3} justify="space-between" flexWrap="wrap">
        <Button
          variant="ghost"
          borderRadius="full"
          minH="44px"
          onClick={onScanAgain}
        >
          <ScanBarcode size={16} />
          Skannaa uusi
        </Button>
        <Button
          colorPalette="teal"
          variant={owned ? 'outline' : 'solid'}
          borderRadius="full"
          minH="44px"
          onClick={() => onAddDraft(draft)}
        >
          <Plus size={16} />
          {addLabel}
        </Button>
      </HStack>
    </VStack>
  );
}

export function BarcodeSearchDialog({
  open,
  onClose,
  onOpenItem,
  onAddDraft,
}: BarcodeSearchDialogProps) {
  const titleId = useId();
  const [phase, dispatch] = useReducer(phaseReducer, {
    kind: 'scanning',
    attempt: 0,
  });

  const handleCode = async (code: string) => {
    dispatch({ type: 'load', code });
    try {
      const items = await getAllItems();
      const byBarcode = findLibraryMatches(items, { barcode: code });
      if (byBarcode.length > 0) {
        dispatch({
          type: 'resolve',
          code,
          lookup: null,
          matches: byBarcode,
          error: null,
        });
        return;
      }
      const lookup = await fetchBarcodeLookup(code);
      const matches = lookup
        ? findLibraryMatches(items, {
            barcode: code,
            title: lookup.title,
            creator: lookup.creator,
          })
        : [];
      dispatch({ type: 'resolve', code, lookup, matches, error: null });
    } catch (error) {
      dispatch({
        type: 'resolve',
        code,
        lookup: null,
        matches: [],
        error:
          error instanceof BarcodeLookupError
            ? error.message
            : 'Yhteysvirhe. Yritä hetken päästä uudelleen.',
      });
    }
  };

  const close = () => {
    onClose();
    dispatch({ type: 'scan' });
  };

  return (
    <DialogRoot
      open={open}
      onOpenChange={event => !event.open && close()}
      size={{ base: 'full', md: 'md' }}
      lazyMount
      unmountOnExit
    >
      <DialogContent
        aria-labelledby={titleId}
        borderRadius={{ base: 0, md: '3xl' }}
        // size "full" on mobile sets a full-height minimum; don't let it leak
        // into the desktop "md" dialog (it left a tall empty panel).
        minH={{ md: 'auto' }}
        h={{ md: 'auto' }}
      >
        <DialogHeader>
          <DialogTitle id={titleId}>
            {phase.kind === 'scanning'
              ? 'Skannaa viivakoodi'
              : 'Viivakoodihaku'}
          </DialogTitle>
        </DialogHeader>
        <DialogCloseTrigger />
        <DialogBody pb={6}>
          {phase.kind === 'scanning' && (
            <BarcodeScannerView
              key={phase.attempt}
              onCode={code => void handleCode(code)}
            />
          )}
          {phase.kind === 'loading' && (
            <VStack py={16} gap={3} color="gray.600" role="status">
              <Spinner size="lg" color="teal.500" />
              <Text fontSize="sm">Haetaan tietoja koodilla {phase.code}…</Text>
            </VStack>
          )}
          {phase.kind === 'result' && (
            <ScanResult
              phase={phase}
              onOpenItem={item => {
                close();
                onOpenItem(item);
              }}
              onAddDraft={draft => {
                close();
                onAddDraft(draft);
              }}
              onScanAgain={() => dispatch({ type: 'scan' })}
            />
          )}
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  );
}
