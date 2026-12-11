import type { LibraryItem } from '@/types';

export const CATALOG_SORTS = [
  'added',
  'title',
  'creator',
  'year',
  'shelf',
] as const;

export type CatalogSort = (typeof CATALOG_SORTS)[number];

export const DEFAULT_CATALOG_SORT: CatalogSort = 'added';

export const CATALOG_SORT_LABELS: Record<CatalogSort, string> = {
  added: 'Lisätty',
  title: 'Nimike',
  creator: 'Tekijä',
  year: 'Vuosi',
  shelf: 'Hylly',
};

export function isCatalogSort(
  value: string | null | undefined
): value is CatalogSort {
  return (
    value === 'added' ||
    value === 'title' ||
    value === 'creator' ||
    value === 'year' ||
    value === 'shelf'
  );
}

export function parseCatalogSort(
  value: string | null | undefined
): CatalogSort | null {
  return isCatalogSort(value) ? value : null;
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, 'fi', { sensitivity: 'base', numeric: true });
}

function createdAtMs(item: LibraryItem): number {
  const value = item.createdAt as
    { toMillis?: () => number; toDate?: () => Date } | Date | null | undefined;
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isFinite(time) ? time : 0;
  }
  if (value && typeof value.toMillis === 'function') {
    const time = value.toMillis();
    return Number.isFinite(time) ? time : 0;
  }
  if (value && typeof value.toDate === 'function') {
    const time = value.toDate().getTime();
    return Number.isFinite(time) ? time : 0;
  }
  return 0;
}

function tieBreak(a: LibraryItem, b: LibraryItem): number {
  return compareText(a.title, b.title) || a.id.localeCompare(b.id);
}

function shelfCodeOf(item: LibraryItem): string {
  return item.shelfCode?.trim() ?? '';
}

export function compareShelfCode(a: LibraryItem, b: LibraryItem): number {
  const aShelf = shelfCodeOf(a);
  const bShelf = shelfCodeOf(b);
  if (!aShelf && bShelf) return 1;
  if (aShelf && !bShelf) return -1;
  if (!aShelf && !bShelf) return tieBreak(a, b);
  return compareText(aShelf, bShelf) || tieBreak(a, b);
}

export function shelfCodes(items: LibraryItem[]): string[] {
  const seen = new Set<string>();
  for (const item of items) {
    const shelf = shelfCodeOf(item);
    if (shelf) seen.add(shelf);
  }
  return [...seen].sort((a, b) => compareText(a, b));
}

export function sortItems(
  items: LibraryItem[],
  sort: CatalogSort
): LibraryItem[] {
  const ranked = [...items];
  ranked.sort((a, b) => {
    switch (sort) {
      case 'added': {
        return createdAtMs(b) - createdAtMs(a) || tieBreak(a, b);
      }
      case 'title':
        return compareText(a.title, b.title) || a.id.localeCompare(b.id);
      case 'creator': {
        const aCreator = a.creator?.trim() ?? '';
        const bCreator = b.creator?.trim() ?? '';
        if (!aCreator && bCreator) return 1;
        if (aCreator && !bCreator) return -1;
        return compareText(aCreator, bCreator) || tieBreak(a, b);
      }
      case 'year': {
        const aYear = a.year;
        const bYear = b.year;
        if (aYear == null && bYear == null) return tieBreak(a, b);
        if (aYear == null) return 1;
        if (bYear == null) return -1;
        return bYear - aYear || tieBreak(a, b);
      }
      case 'shelf':
        return compareShelfCode(a, b);
      default:
        return 0;
    }
  });
  return ranked;
}
