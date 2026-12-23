'use client';

import {
  Box,
  Container,
  Flex,
  SimpleGrid,
  Text,
  Center,
  Spinner,
  Heading,
} from '@chakra-ui/react';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { LibraryItem } from '@/types';
import { deleteItems, filterItems, getAllItems } from '@/lib/firestore';
import { toaster } from '@/components/ui/toaster-instance';
import { CategoryRail } from '@/components/CategoryRail';
import { CatalogLayoutToggle } from '@/components/CatalogLayoutToggle';
import { CatalogSortSelect } from '@/components/CatalogSortSelect';
import { ShelfFilter } from '@/components/ShelfFilter';
import { ItemCard } from '@/components/ItemCard';
import { ItemRow } from '@/components/ItemRow';
import { SelectionBar } from '@/components/SelectionBar';
import {
  CATEGORY_LABELS,
  categoryCountLabel,
  countLabel,
} from '@/lib/categories';
import { isItemCategory } from '@/lib/categories';
import { shelfCodes, sortItems } from '@/lib/catalogSort';
import { ITEM_CATEGORIES } from '@/types';
import { useCatalogLayout } from '@/hooks/useCatalogLayout';
import { useCatalogSelection } from '@/hooks/useCatalogSelection';
import { useCatalogSort } from '@/hooks/useCatalogSort';

const PAGE_SIZE = 60;

function catalogTitles({
  missingOnly,
  selectedCategory,
  searchTerm,
  count,
}: {
  missingOnly: boolean;
  selectedCategory: string;
  searchTerm: string;
  count: number;
}) {
  const categorySelected =
    !!selectedCategory && isItemCategory(selectedCategory);
  const heading = missingOnly
    ? countLabel(count, 'puuttuva', 'puuttuvaa')
    : categorySelected
      ? categoryCountLabel(selectedCategory, count)
      : searchTerm
        ? countLabel(count, 'osuma', 'osumaa')
        : countLabel(count, 'nimike', 'nimikettä');
  const pageTitle = categorySelected
    ? CATEGORY_LABELS[selectedCategory]
    : searchTerm
      ? 'Hakutulokset'
      : 'Kaikki nimikkeet';
  const fullTitle = missingOnly ? `${pageTitle}: puuttuvat` : pageTitle;
  return { heading, fullTitle };
}

interface ItemsListProps {
  searchTerm?: string;
  selectedCategory?: string;
  missingOnly?: boolean;
  onCategoryFilter?: (category: string) => void;
  onMissingFilter?: (missingOnly: boolean) => void;
  onViewItem?: (item: LibraryItem) => void;
  refreshTrigger?: number;
}

type ListState = {
  items: LibraryItem[];
  loading: boolean;
  visibleCount: number;
};

type ListAction =
  | { type: 'setItems'; items: LibraryItem[] }
  | { type: 'setLoading'; loading: boolean }
  | { type: 'setVisibleCount'; visibleCount: number }
  | { type: 'resetVisible' };

function listReducer(state: ListState, action: ListAction): ListState {
  switch (action.type) {
    case 'setItems':
      return { ...state, items: action.items, visibleCount: PAGE_SIZE };
    case 'setLoading':
      return { ...state, loading: action.loading };
    case 'setVisibleCount':
      return { ...state, visibleCount: action.visibleCount };
    case 'resetVisible':
      return { ...state, visibleCount: PAGE_SIZE };
    default:
      return state;
  }
}

export default function ItemsList({
  searchTerm = '',
  selectedCategory = '',
  missingOnly = false,
  onCategoryFilter,
  onMissingFilter,
  onViewItem,
  refreshTrigger = 0,
}: ItemsListProps) {
  const [state, dispatch] = useReducer(listReducer, {
    items: [],
    loading: true,
    visibleCount: PAGE_SIZE,
  });
  const { items, loading, visibleCount } = state;
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useCatalogLayout();
  const [sort, setSort] = useCatalogSort();
  const selection = useCatalogSelection();
  const { prune } = selection;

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

  const [shelfFilter, setShelfFilter] = useState('');

  const shelfOptions = useMemo(() => shelfCodes(items), [items]);

  const activeShelf = shelfOptions.includes(shelfFilter) ? shelfFilter : '';

  const listKey = [
    searchTerm,
    selectedCategory,
    missingOnly,
    sort,
    activeShelf,
  ].join('|');

  useEffect(() => {
    dispatch({ type: 'resetVisible' });
  }, [listKey]);

  useEffect(() => {
    prune(items.map(item => item.id));
  }, [items, prune]);

  const visible = useMemo(
    () =>
      sortItems(
        filterItems(items, searchTerm, selectedCategory, missingOnly).filter(
          item => !activeShelf || (item.shelfCode?.trim() ?? '') === activeShelf
        ),
        sort
      ),
    [items, searchTerm, selectedCategory, missingOnly, sort, activeShelf]
  );

  const shown = visible.slice(0, visibleCount);

  const counts = useMemo(() => {
    return Object.fromEntries(
      ITEM_CATEGORIES.map(category => [
        category,
        items.filter(item => item.category === category).length,
      ])
    );
  }, [items]);

  const missingCount = useMemo(
    () => items.filter(item => item.status === 'missing').length,
    [items]
  );

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || shown.length >= visible.length) return undefined;

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          dispatch({
            type: 'setVisibleCount',
            visibleCount: Math.min(visibleCount + PAGE_SIZE, visible.length),
          });
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shown.length, visible.length, visibleCount]);

  const titles = catalogTitles({
    missingOnly,
    selectedCategory,
    searchTerm,
    count: visible.length,
  });

  const collectionEmpty = items.length === 0;

  const handleBulkDelete = async () => {
    const toDelete = [...selection.ids];
    if (toDelete.length === 0) return;
    selection.setDeleting(true);
    try {
      await deleteItems(toDelete);
      const removed = new Set(toDelete);
      dispatch({
        type: 'setItems',
        items: items.filter(item => !removed.has(item.id)),
      });
      toaster.success({
        title: 'Poistettu',
        description:
          toDelete.length === 1
            ? 'Nimike poistettiin kirjastosta.'
            : `${countLabel(toDelete.length, 'nimike', 'nimikettä')} poistettiin kirjastosta.`,
      });
      selection.clear();
    } catch (error) {
      console.error('Error deleting items:', error);
      toaster.error({
        title: 'Virhe',
        description: 'Nimikkeiden poistaminen epäonnistui.',
      });
    } finally {
      selection.setDeleting(false);
    }
  };

  if (loading) {
    return (
      <Center py={24}>
        <Heading as="h1" srOnly>
          Kirjasto
        </Heading>
        <Spinner size="xl" color="teal.600" aria-label="Ladataan nimikkeitä" />
      </Center>
    );
  }

  return (
    <Container
      maxW="7xl"
      pt={{ base: 4, md: 6 }}
      pb={selection.active ? { base: 24, md: 28 } : { base: 4, md: 6 }}
    >
      <CategoryRail
        counts={counts}
        total={items.length}
        missingCount={missingCount}
        selectedCategory={selectedCategory}
        missingOnly={missingOnly}
        onSelectCategory={category => onCategoryFilter?.(category)}
        onToggleMissing={value => onMissingFilter?.(value)}
      />

      <Flex align="center" justify="space-between" gap={3} mb={4}>
        <Box>
          <Heading as="h1" srOnly>
            {titles.fullTitle}
          </Heading>
          <Text fontSize="sm" color="fg.muted" aria-live="polite">
            {titles.heading}
          </Text>
        </Box>
        <Flex
          align="center"
          gap={2}
          flexShrink={0}
          flexWrap="wrap"
          justify="flex-end"
        >
          {shelfOptions.length > 0 && (
            <ShelfFilter
              shelfCodes={shelfOptions}
              selectedShelf={activeShelf}
              onChange={setShelfFilter}
            />
          )}
          <CatalogSortSelect sort={sort} onChange={setSort} />
          <CatalogLayoutToggle layout={layout} onChange={setLayout} />
        </Flex>
      </Flex>

      {visible.length === 0 ? (
        <Box
          bg="bg.panel"
          borderRadius="2xl"
          px={6}
          py={16}
          textAlign="center"
          color="fg.muted"
        >
          <Text fontWeight="medium" color="fg" mb={1}>
            {collectionEmpty ? 'Kirjasto on tyhjä' : 'Ei nimikkeitä'}
          </Text>
          <Text fontSize="sm">
            {collectionEmpty
              ? 'Lisää ensimmäinen nimike Lisää-painikkeesta.'
              : 'Kokeile toista hakua tai valitse toinen kategoria.'}
          </Text>
        </Box>
      ) : (
        <>
          {layout === 'rows' ? (
            <Box
              bg="bg.panel"
              borderRadius="2xl"
              overflow="hidden"
              borderWidth="1px"
              borderColor="blackAlpha.100"
            >
              {shown.map(item => (
                <ItemRow
                  key={item.id}
                  item={item}
                  selecting={selection.active}
                  selected={selection.ids.has(item.id)}
                  onOpen={next => onViewItem?.(next)}
                  onToggle={selection.toggle}
                  onStartSelect={selection.start}
                />
              ))}
            </Box>
          ) : (
            <SimpleGrid
              columns={{ base: 2, sm: 3, md: 4, lg: 5, xl: 6 }}
              gap={{ base: 3, md: 5 }}
            >
              {shown.map(item => (
                <ItemCard
                  key={item.id}
                  item={item}
                  selecting={selection.active}
                  selected={selection.ids.has(item.id)}
                  onOpen={next => onViewItem?.(next)}
                  onToggle={selection.toggle}
                  onStartSelect={selection.start}
                />
              ))}
            </SimpleGrid>
          )}
          <Box ref={sentinelRef} h="1px" />
        </>
      )}
      {selection.active && (
        <SelectionBar
          count={selection.ids.size}
          deleting={selection.deleting}
          confirmOpen={selection.confirmOpen}
          onConfirmOpenChange={selection.setConfirmOpen}
          onClear={selection.clear}
          onDelete={handleBulkDelete}
        />
      )}
    </Container>
  );
}
