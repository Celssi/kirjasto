import type { ItemCategory, ItemStatus, LibraryItem } from '@/types';

const CREATOR_CATEGORIES: ItemCategory[] = ['kirja', 'pokkari', 'cd'];

export interface ParsedItem {
  category: ItemCategory;
  raw: string;
  title: string;
  creator?: string;
  seriesNumber?: string;
  shelfCode?: string;
  originalTitle?: string;
  year?: number;
  status: ItemStatus;
}

const DVD_CODE = /\s*\((\d+)\)\s*$/;
const SERIES_PREFIX = /^(\d{1,3})\.\s+(.*)$/;
const CHRISTIE_MISSING = /^(.*?)\s*\(([^,]+),\s*(\d{4})(?:,\s*[^)]+)?\)\s*$/;

export function parseRawItem(
  raw: string,
  category: ItemCategory,
  status: ItemStatus = 'owned'
): ParsedItem {
  const trimmed = raw.trim();
  let working = trimmed;
  let shelfCode: string | undefined;
  const year: number | undefined = undefined;
  const originalTitle: string | undefined = undefined;

  if (category === 'dvd') {
    const codeMatch = working.match(DVD_CODE);
    if (codeMatch) {
      shelfCode = codeMatch[1];
      working = working.slice(0, codeMatch.index).trim();
    }
  }

  if (status === 'missing') {
    const missingMatch = working.match(CHRISTIE_MISSING);
    if (missingMatch) {
      return {
        category,
        raw: trimmed,
        title: missingMatch[1].trim(),
        creator: 'Agatha Christie',
        originalTitle: missingMatch[2].trim(),
        year: Number(missingMatch[3]),
        seriesNumber: undefined,
        status,
      };
    }
  }

  let creator: string | undefined;
  let title = working;

  if (CREATOR_CATEGORIES.includes(category) && working.includes(' - ')) {
    const [maybeCreator, ...rest] = working.split(' - ');
    const restTitle = rest.join(' - ').trim();
    if (maybeCreator && restTitle && maybeCreator.length <= 60) {
      creator = maybeCreator.trim();
      title = restTitle;
    }
  }

  const seriesMatch = title.match(SERIES_PREFIX);
  let seriesNumber: string | undefined;
  if (seriesMatch && creator) {
    seriesNumber = seriesMatch[1];
    title = seriesMatch[2];
  }

  return {
    category,
    raw: trimmed,
    title,
    creator,
    seriesNumber,
    shelfCode,
    originalTitle,
    year,
    status,
  };
}

export function importKey(item: Pick<LibraryItem, 'category' | 'raw'>): string {
  return `${item.category}|${item.raw}`;
}
