'use client';

import {
  Container,
  SimpleGrid,
  Text,
  VStack,
  HStack,
  Button,
  Spinner,
  Center,
  Box,
  Badge,
  useDisclosure,
} from '@chakra-ui/react';
import { useEffect, useMemo, useReducer } from 'react';
import { Edit, Trash2 } from 'lucide-react';
import type { LibraryItem } from '@/types';
import { deleteItem, filterItems, getAllItems } from '@/lib/firestore';
import { toaster } from '@/components/ui/toaster-instance';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';
import { CategoryBadge } from '@/components/CategoryBadge';
import { CoverImage } from '@/components/CoverImage';
import { CATEGORY_LABELS } from '@/lib/categories';
import { ITEM_CATEGORIES } from '@/types';

interface ItemsListProps {
  searchTerm?: string;
  selectedCategory?: string;
  missingOnly?: boolean;
  onEditItem?: (item: LibraryItem) => void;
  onViewItem?: (item: LibraryItem) => void;
  refreshTrigger?: number;
}

type ListState = {
  items: LibraryItem[];
  loading: boolean;
  itemToDelete: LibraryItem | null;
  deleting: boolean;
};

type ListAction =
  | { type: 'setItems'; items: LibraryItem[] }
  | { type: 'setLoading'; loading: boolean }
  | { type: 'setItemToDelete'; item: LibraryItem | null }
  | { type: 'setDeleting'; deleting: boolean }
  | { type: 'removeItem'; itemId: string };

function listReducer(state: ListState, action: ListAction): ListState {
  switch (action.type) {
    case 'setItems':
      return { ...state, items: action.items };
    case 'setLoading':
      return { ...state, loading: action.loading };
    case 'setItemToDelete':
      return { ...state, itemToDelete: action.item };
    case 'setDeleting':
      return { ...state, deleting: action.deleting };
    case 'removeItem':
      return {
        ...state,
        items: state.items.filter(item => item.id !== action.itemId),
      };
    default:
      return state;
  }
}

export default function ItemsList({
  searchTerm = '',
  selectedCategory = '',
  missingOnly = false,
  onEditItem,
  onViewItem,
  refreshTrigger = 0,
}: ItemsListProps) {
  const [state, dispatch] = useReducer(listReducer, {
    items: [],
    loading: true,
    itemToDelete: null,
    deleting: false,
  });
  const { items, loading, itemToDelete, deleting } = state;
  const {
    open: isDeleteDialogOpen,
    onOpen: openDeleteDialog,
    onClose: closeDeleteDialog,
  } = useDisclosure();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        dispatch({ type: 'setLoading', loading: true });
        const all = await getAllItems();
        if (cancelled) return;
        dispatch({ type: 'setItems', items: all });
      } catch (error) {
        if (cancelled) return;
        console.error('Error loading items:', error);
        toaster.error({
          title: 'Virhe',
          description: 'Nimikkeiden lataaminen epäonnistui.',
        });
      } finally {
        if (!cancelled) {
          dispatch({ type: 'setLoading', loading: false });
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [refreshTrigger]);

  const visible = useMemo(
    () => filterItems(items, searchTerm, selectedCategory, missingOnly),
    [items, searchTerm, selectedCategory, missingOnly]
  );

  const counts = useMemo(() => {
    return ITEM_CATEGORIES.map(category => ({
      category,
      count: items.filter(item => item.category === category).length,
    })).filter(entry => entry.count > 0);
  }, [items]);

  const handleDelete = async () => {
    if (!itemToDelete) return;
    dispatch({ type: 'setDeleting', deleting: true });
    try {
      await deleteItem(itemToDelete.id);
      dispatch({ type: 'removeItem', itemId: itemToDelete.id });
      toaster.success({
        title: 'Poistettu',
        description: 'Nimike poistettiin kirjastosta.',
      });
    } catch {
      toaster.error({
        title: 'Virhe',
        description: 'Nimikkeen poistaminen epäonnistui.',
      });
    } finally {
      dispatch({ type: 'setDeleting', deleting: false });
      dispatch({ type: 'setItemToDelete', item: null });
      closeDeleteDialog();
    }
  };

  if (loading) {
    return (
      <Center py={20}>
        <Spinner size="xl" color="teal.500" />
      </Center>
    );
  }

  return (
    <Container maxW="6xl" py={6}>
      {counts.length > 0 && (
        <HStack gap={2} flexWrap="wrap" mb={4}>
          {counts.map(entry => (
            <Badge key={entry.category} variant="subtle" colorPalette="teal">
              {CATEGORY_LABELS[entry.category]} {entry.count}
            </Badge>
          ))}
          <Badge variant="outline">Yhteensä {items.length}</Badge>
        </HStack>
      )}

      {visible.length === 0 ? (
        <Text color="gray.500" textAlign="center" py={16}>
          Ei nimikkeitä näillä suodattimilla.
        </Text>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          {visible.map(item => (
            <Box
              key={item.id}
              bg="white"
              borderWidth="1px"
              borderColor="gray.200"
              borderRadius="lg"
              p={3}
              cursor="pointer"
              onClick={() => onViewItem?.(item)}
              _hover={{ borderColor: 'teal.300', shadow: 'sm' }}
            >
              <HStack align="start" gap={3}>
                <CoverImage
                  src={item.coverUrl}
                  alt={item.title}
                  size="sm"
                />
                <VStack align="start" gap={1} flex={1} minW={0}>
                  <HStack gap={2} flexWrap="wrap">
                    <CategoryBadge category={item.category} />
                    {item.status === 'missing' && (
                      <Badge colorPalette="orange">Puuttuu</Badge>
                    )}
                  </HStack>
                  <Text fontWeight="semibold" lineClamp={2}>
                    {item.title}
                  </Text>
                  {item.creator && (
                    <Text fontSize="sm" color="gray.600" lineClamp={1}>
                      {item.creator}
                    </Text>
                  )}
                  <Text fontSize="sm" color="gray.500">
                    {[item.year, item.seriesNumber && `#${item.seriesNumber}`]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </VStack>
                <VStack gap={1}>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label="Muokkaa"
                    onClick={event => {
                      event.stopPropagation();
                      onEditItem?.(item);
                    }}
                  >
                    <Edit size={14} />
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    colorPalette="red"
                    aria-label="Poista"
                    onClick={event => {
                      event.stopPropagation();
                      dispatch({ type: 'setItemToDelete', item });
                      openDeleteDialog();
                    }}
                  >
                    <Trash2 size={14} />
                  </Button>
                </VStack>
              </HStack>
            </Box>
          ))}
        </SimpleGrid>
      )}

      <DialogRoot
        open={isDeleteDialogOpen}
        onOpenChange={e => !e.open && closeDeleteDialog()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Poista nimike</DialogTitle>
          </DialogHeader>
          <DialogBody>
            Haluatko poistaa nimikkeen {itemToDelete?.title}?
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={closeDeleteDialog}>
              Peruuta
            </Button>
            <Button
              colorPalette="red"
              onClick={handleDelete}
              loading={deleting}
            >
              Poista
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </Container>
  );
}
