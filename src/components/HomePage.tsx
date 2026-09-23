'use client';

import { useReducer, useEffect, useCallback, Suspense } from 'react';
import { Box, Spinner, Center } from '@chakra-ui/react';
import {
  useSearchParams,
  useRouter,
  type ReadonlyURLSearchParams,
} from 'next/navigation';
import { AnimatePresence, m } from 'motion/react';
import { useAuth } from '@/context/AuthContext';
import type { LibraryItem, ViewMode } from '@/types';
import { usePWA } from '@/hooks/usePWA';
import { getItem, getAllItems, filterItems } from '@/lib/firestore';
import { toaster } from '@/components/ui/toaster-instance';
import { motionTransition, useMotionSafeTransition } from '@/lib/motion';
import LoginPage from '@/components/LoginPage';
import AppHeader from '@/components/AppHeader';
import ItemsList from '@/components/ItemsList';
import ItemEditor from '@/components/ItemEditor';
import ItemViewer from '@/components/ItemViewer';

function getViewFromSearchParams(
  searchParams: ReadonlyURLSearchParams
): ViewMode {
  const view = searchParams.get('view');
  if (view && ['list', 'editor', 'viewer'].includes(view)) {
    return view as ViewMode;
  }
  return 'list';
}

function getItemIdFromSearchParams(
  searchParams: ReadonlyURLSearchParams
): string | null {
  return searchParams.get('item');
}

type HomeState = {
  selectedItem: LibraryItem | null;
  searchTerm: string;
  selectedCategory: string;
  missingOnly: boolean;
  listRefreshTrigger: number;
};

type HomeAction =
  | { type: 'setSearchTerm'; searchTerm: string }
  | { type: 'setSelectedCategory'; selectedCategory: string }
  | { type: 'setMissingOnly'; missingOnly: boolean }
  | { type: 'setSelectedItem'; item: LibraryItem | null }
  | { type: 'refreshList' };

function homeReducer(state: HomeState, action: HomeAction): HomeState {
  switch (action.type) {
    case 'setSearchTerm':
      return { ...state, searchTerm: action.searchTerm };
    case 'setSelectedCategory':
      return { ...state, selectedCategory: action.selectedCategory };
    case 'setMissingOnly':
      return { ...state, missingOnly: action.missingOnly };
    case 'setSelectedItem':
      return { ...state, selectedItem: action.item };
    case 'refreshList':
      return { ...state, listRefreshTrigger: state.listRefreshTrigger + 1 };
    default:
      return state;
  }
}

const initialHomeState: HomeState = {
  selectedItem: null,
  searchTerm: '',
  selectedCategory: '',
  missingOnly: false,
  listRefreshTrigger: 0,
};

function HomeContent() {
  const { user, loading, isAllowedUser } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const viewTransition = useMotionSafeTransition(motionTransition.fast);

  const viewMode = getViewFromSearchParams(searchParams);
  const itemIdFromUrl = getItemIdFromSearchParams(searchParams);

  const [state, dispatch] = useReducer(homeReducer, initialHomeState);
  const {
    selectedItem,
    searchTerm,
    selectedCategory,
    missingOnly,
    listRefreshTrigger,
  } = state;

  const { isInstallable, installPWA } = usePWA();

  const handleViewChange = useCallback(
    (view: ViewMode, itemId?: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (view === 'list') {
        params.delete('view');
        params.delete('item');
      } else {
        params.set('view', view);
        if (itemId) {
          params.set('item', itemId);
        } else {
          params.delete('item');
        }
      }
      const newUrl = params.toString() ? `/?${params.toString()}` : '/';
      router.push(newUrl);
    },
    [router, searchParams]
  );

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    const currentView = getViewFromSearchParams(searchParams);

    const loadItemFromUrl = async () => {
      if (
        itemIdFromUrl &&
        (currentView === 'editor' || currentView === 'viewer')
      ) {
        try {
          const item = await getItem(itemIdFromUrl);
          if (cancelled) return;
          if (item) {
            dispatch({ type: 'setSelectedItem', item });
          } else {
            handleViewChange('list');
          }
        } catch (error) {
          if (cancelled) return;
          console.error('Error loading item:', error);
          handleViewChange('list');
        }
      } else if (currentView === 'list') {
        dispatch({ type: 'setSelectedItem', item: null });
      }
    };

    void loadItemFromUrl();
    return () => {
      cancelled = true;
    };
  }, [itemIdFromUrl, searchParams, user, handleViewChange]);

  if (loading) {
    return (
      <Center h="100vh">
        <Spinner size="xl" color="teal.500" />
      </Center>
    );
  }

  if (!user || !isAllowedUser(user.email)) {
    return <LoginPage />;
  }

  const handleAddItem = () => {
    dispatch({ type: 'setSelectedItem', item: null });
    handleViewChange('editor');
  };

  const handleEditItem = (item: LibraryItem) => {
    dispatch({ type: 'setSelectedItem', item });
    handleViewChange('editor', item.id);
  };

  const handleViewItem = (item: LibraryItem) => {
    dispatch({ type: 'setSelectedItem', item });
    handleViewChange('viewer', item.id);
  };

  const handleSaveItem = () => {
    dispatch({ type: 'setSelectedItem', item: null });
    dispatch({ type: 'refreshList' });
    handleViewChange('list');
  };

  const handleCancelEdit = () => {
    dispatch({ type: 'setSelectedItem', item: null });
    handleViewChange('list');
  };

  const handleBackToList = () => {
    dispatch({ type: 'setSelectedItem', item: null });
    handleViewChange('list');
  };

  const handleRandom = async () => {
    try {
      const items = await getAllItems();
      const pool = filterItems(
        items,
        '',
        selectedCategory,
        false
      ).filter(item => item.status === 'owned');
      if (pool.length === 0) {
        toaster.create({
          title: 'Ei arvottavaa',
          description: 'Valitussa kategoriassa ei ole nimikkeitä.',
        });
        return;
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      handleViewItem(pick);
    } catch {
      toaster.error({
        title: 'Virhe',
        description: 'Satunnaisen nimikkeen arvonta epäonnistui.',
      });
    }
  };

  return (
    <Box minH="100vh" bg="gray.50">
      <AppHeader
        onAddItem={handleAddItem}
        onSearch={term => dispatch({ type: 'setSearchTerm', searchTerm: term })}
        searchTerm={searchTerm}
        onCategoryFilter={category =>
          dispatch({ type: 'setSelectedCategory', selectedCategory: category })
        }
        selectedCategory={selectedCategory}
        onMissingFilter={value =>
          dispatch({ type: 'setMissingOnly', missingOnly: value })
        }
        missingOnly={missingOnly}
        isInstallable={isInstallable}
        onInstall={installPWA}
        showSearch={viewMode === 'list'}
        onRandom={handleRandom}
      />
      <AnimatePresence mode="wait">
        <m.div
          key={viewMode}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={viewTransition}
        >
          {viewMode === 'editor' ? (
            <ItemEditor
              key={selectedItem?.id ?? 'new'}
              item={selectedItem}
              onSave={handleSaveItem}
              onCancel={handleCancelEdit}
            />
          ) : viewMode === 'viewer' && selectedItem ? (
            <ItemViewer
              item={selectedItem}
              onEdit={() => handleEditItem(selectedItem)}
              onBack={handleBackToList}
            />
          ) : (
            <ItemsList
              searchTerm={searchTerm}
              selectedCategory={selectedCategory}
              missingOnly={missingOnly}
              onEditItem={handleEditItem}
              onViewItem={handleViewItem}
              refreshTrigger={listRefreshTrigger}
            />
          )}
        </m.div>
      </AnimatePresence>
    </Box>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <Center h="100vh">
          <Spinner size="xl" color="teal.500" />
        </Center>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
