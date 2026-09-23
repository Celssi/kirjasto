'use client';

import { useCallback, useEffect, useState } from 'react';

export type CatalogLayout = 'grid' | 'rows';

const STORAGE_KEY = 'kirjasto.catalogLayout';

export function useCatalogLayout() {
  const [layout, setLayoutState] = useState<CatalogLayout>('grid');

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'rows' || stored === 'grid') {
      setLayoutState(stored);
    }
  }, []);

  const setLayout = useCallback((next: CatalogLayout) => {
    setLayoutState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  return [layout, setLayout] as const;
}
