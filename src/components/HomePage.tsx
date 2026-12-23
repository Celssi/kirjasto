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
import type { ItemDraft, LibraryItem, ViewMode } from '@/types';
import { usePWA } from '@/hooks/usePWA';
import { getItem, getAllItems, filterItems, deleteItem } from '@/lib/firestore';
import { toaster } from '@/components/ui/toaster-instance';
import { motionTransition, useMotionSafeTransition } from '@/lib/motion';
import LoginPage from '@/components/LoginPage';
import AppHeader from '@/components/AppHeader';
import ItemsList from '@/components/ItemsList';
import ItemEditor from '@/components/ItemEditor';
import ItemViewer from '@/components/ItemViewer';
import { BarcodeSearchDialog } from '@/components/BarcodeSearchDialog';
import { useCatalogBackup } from '@/hooks/useCatalogBackup';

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
  catalog: LibraryItem[];
  listRefreshTrigger: number;
  deleting: boolean;
  draft: ItemDraft | null;
  scanOpen: boolean;
};

type HomeAction =
  | { type: 'setSearchTerm'; searchTerm: string }
  | { type: 'setSelectedCategory'; selectedCategory: string }
  | { type: 'setMissingOnly'; missingOnly: boolean }
  | { type: 'setSelectedItem'; item: LibraryItem | null }
  | { type: 'setDraft'; draft: ItemDraft }
  | { type: 'setScanOpen'; scanOpen: boolean }
  | { type: 'refreshList' }
  | { type: 'setCatalog'; items: LibraryItem[] }
  | { type: 'setDeleting'; deleting: boolean };

function homeReducer(state: HomeState, action: HomeAction): HomeState {
  switch (action.type) {
    case 'setSearchTerm':
      return { ...state, searchTerm: action.searchTerm };
    case 'setSelectedCategory':
      return { ...state, selectedCategory: action.selectedCategory };
    case 'setMissingOnly':
      return { ...state, missingOnly: action.missingOnly };
    case 'setSelectedItem':
      return { ...state, selectedItem: action.item, draft: null };
    case 'setDraft':
      return { ...state, selectedItem: null, draft: action.draft };
    case 'setScanOpen':
      return { ...state, scanOpen: action.scanOpen };
    case 'refreshList':
      return { ...state, listRefreshTrigger: state.listRefreshTrigger + 1 };
    case 'setCatalog':
      return { ...state, catalog: action.items };
    case 'setDeleting':
      return { ...state, deleting: action.deleting };
    default:
      return state;
  }
}

const initialHomeState: HomeState = {
  selectedItem: null,
  searchTerm: '',
  selectedCategory: '',
  missingOnly: false,
  catalog: [],
  listRefreshTrigger: 0,
  deleting: false,
  draft: null,
  scanOpen: false,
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
    catalog,
    listRefreshTrigger,
    deleting,
    draft,
    scanOpen,
  } = state;

  const { isInstallable, installPWA } = usePWA();
  const {
    importInputRef,
    handleExportJson,
    handleExportCsv,
    handleImportFile,
    openImport,
  } = useCatalogBackup(user?.uid, () => dispatch({ type: 'refreshList' }));

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    getAllItems()
      .then(items => {
        if (cancelled) return;
        dispatch({ type: 'setCatalog', items });
      })
      .catch(error => {
        if (cancelled) return;
        console.error('Error loading catalog:', error);
      });

    return () => {
      cancelled = true;
    };
  }, [listRefreshTrigger, user]);

  const handleViewChange = useCallback(
    (view: ViewMode, itemId?: string) => {
      const params = new URLSearchParams(window.location.search);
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
    [router]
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
      <Center as="main" h="100vh" aria-busy="true">
        <Spinner size="xl" color="teal.600" aria-label="Ladataan" />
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

  const handleAddDraft = (nextDraft: ItemDraft) => {
    dispatch({ type: 'setDraft', draft: nextDraft });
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

  const handleDeleteItem = async () => {
    if (!selectedItem) return;
    dispatch({ type: 'setDeleting', deleting: true });
    try {
      await deleteItem(selectedItem.id);
      toaster.success({
        title: 'Poistettu',
        description: 'Nimike poistettiin kirjastosta.',
      });
      dispatch({ type: 'refreshList' });
      handleBackToList();
    } catch {
      toaster.error({
        title: 'Virhe',
        description: 'Nimikkeen poistaminen epäonnistui.',
      });
    } finally {
      dispatch({ type: 'setDeleting', deleting: false });
    }
  };

  const handleRandom = async () => {
    try {
      const items = await getAllItems();
      const pool = filterItems(items, '', selectedCategory, false).filter(
        item => item.status === 'owned'
      );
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
    <Box minH="100vh" bg="bg.canvas">
      <a href="#sisalto" className="skip-link">
        Siirry sisältöön
      </a>
      <AppHeader
        onAddItem={handleAddItem}
        onSearch={term => dispatch({ type: 'setSearchTerm', searchTerm: term })}
        searchTerm={searchTerm}
        isInstallable={isInstallable}
        onInstall={installPWA}
        showSearch={viewMode === 'list'}
        onRandom={handleRandom}
        onScan={() => dispatch({ type: 'setScanOpen', scanOpen: true })}
        onExportJson={() => void handleExportJson()}
        onExportCsv={() => void handleExportCsv()}
        onImportJson={openImport}
      />
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={event => void handleImportFile(event.target.files?.[0])}
      />
      <BarcodeSearchDialog
        open={scanOpen}
        onClose={() => dispatch({ type: 'setScanOpen', scanOpen: false })}
        onOpenItem={handleViewItem}
        onAddDraft={handleAddDraft}
      />
      <Box as="main" id="sisalto" tabIndex={-1} outline="none">
        <AnimatePresence mode="wait">
          <m.div
            key={viewMode}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={viewTransition}
          >
            {viewMode === 'editor' &&
            itemIdFromUrl &&
            selectedItem?.id !== itemIdFromUrl ? (
              // Älä näytä tyhjää muokkauslomaketta ennen kuin nimike on ladattu:
              // tyhjien kenttien tallennus poistaisi tallennetut tiedot.
              <Center h="60vh" aria-busy="true">
                <Spinner size="xl" color="teal.600" aria-label="Ladataan" />
              </Center>
            ) : viewMode === 'editor' ? (
              <ItemEditor
                key={
                  selectedItem?.id ?? (draft ? `draft-${draft.barcode}` : 'new')
                }
                item={selectedItem}
                draft={draft}
                onSave={handleSaveItem}
                onCancel={handleCancelEdit}
              />
            ) : viewMode === 'viewer' && selectedItem ? (
              <ItemViewer
                item={selectedItem}
                catalog={catalog}
                onEdit={() => handleEditItem(selectedItem)}
                onBack={handleBackToList}
                onDelete={handleDeleteItem}
                deleting={deleting}
                onOpenItem={handleViewItem}
              />
            ) : (
              <ItemsList
                searchTerm={searchTerm}
                selectedCategory={selectedCategory}
                missingOnly={missingOnly}
                onCategoryFilter={category =>
                  dispatch({
                    type: 'setSelectedCategory',
                    selectedCategory: category,
                  })
                }
                onMissingFilter={value =>
                  dispatch({ type: 'setMissingOnly', missingOnly: value })
                }
                onViewItem={handleViewItem}
                refreshTrigger={listRefreshTrigger}
              />
            )}
          </m.div>
        </AnimatePresence>
      </Box>
    </Box>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <Center as="main" h="100vh" aria-busy="true">
          <Spinner size="xl" color="teal.600" aria-label="Ladataan" />
        </Center>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
