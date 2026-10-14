'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  DEFAULT_CATALOG_SORT,
  parseCatalogSort,
  type CatalogSort,
} from '@/lib/catalogSort';

const STORAGE_KEY = 'kirjasto.catalogSort';

let rememberedSort: CatalogSort | null = null;

function readStoredSort(): CatalogSort | null {
  return parseCatalogSort(window.localStorage.getItem(STORAGE_KEY));
}

function writeStoredSort(sort: CatalogSort) {
  rememberedSort = sort;
  window.localStorage.setItem(STORAGE_KEY, sort);
}

function replaceSortParam(pathname: string, sort: CatalogSort) {
  const params = new URLSearchParams(window.location.search);
  if (sort === DEFAULT_CATALOG_SORT) {
    params.delete('sort');
  } else {
    params.set('sort', sort);
  }
  const query = params.toString();
  const nextUrl = query ? `${pathname}?${query}` : pathname || '/';
  window.history.replaceState(window.history.state, '', nextUrl);
}

export function useCatalogSort() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const urlSort = parseCatalogSort(searchParams.get('sort'));
  const [sort, setSortState] = useState<CatalogSort>(
    () => urlSort ?? rememberedSort ?? DEFAULT_CATALOG_SORT
  );

  useEffect(() => {
    if (urlSort) {
      writeStoredSort(urlSort);
      setSortState(urlSort);
      return;
    }

    const stored = readStoredSort();
    if (stored) {
      rememberedSort = stored;
      setSortState(stored);
    }
  }, [urlSort]);

  const setSort = useCallback(
    (next: CatalogSort) => {
      setSortState(next);
      writeStoredSort(next);
      replaceSortParam(pathname || '/', next);
    },
    [pathname]
  );

  return [sort, setSort] as const;
}
