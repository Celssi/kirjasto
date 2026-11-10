import type { ItemCategory } from '@/types';

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  kirja: 'Kirjat',
  pokkari: 'Pokkarit',
  cd: 'CD:t',
  dvd: 'DVD:t',
  bluray: 'Blu-rayt',
  manga: 'Manga',
  sarjakuva: 'Sarjakuvat',
};

export const CATEGORY_SHORT: Record<ItemCategory, string> = {
  kirja: 'Kirja',
  pokkari: 'Pokkari',
  cd: 'CD',
  dvd: 'DVD',
  bluray: 'Blu-ray',
  manga: 'Manga',
  sarjakuva: 'Sarjakuva',
};

export const CATEGORY_COLORS: Record<ItemCategory, string> = {
  kirja: 'teal',
  pokkari: 'orange',
  cd: 'purple',
  dvd: 'blue',
  bluray: 'cyan',
  manga: 'pink',
  sarjakuva: 'yellow',
};

export const CATEGORY_PLACEHOLDER: Record<ItemCategory, string> = {
  kirja: '#0f766e',
  pokkari: '#c2410c',
  cd: '#6d28d9',
  dvd: '#1d4ed8',
  bluray: '#0e7490',
  manga: '#be185d',
  sarjakuva: '#a16207',
};

export const CATEGORY_ASPECT: Record<ItemCategory, 'portrait' | 'square'> = {
  kirja: 'portrait',
  pokkari: 'portrait',
  cd: 'square',
  dvd: 'portrait',
  bluray: 'portrait',
  manga: 'portrait',
  sarjakuva: 'portrait',
};

export function isItemCategory(value: string): value is ItemCategory {
  return value in CATEGORY_LABELS;
}

export function categoryLabel(category: string): string {
  return isItemCategory(category) ? CATEGORY_LABELS[category] : category;
}

/** Singular and partitive forms for Finnish counts ("1 kirja", "206 kirjaa"). */
const CATEGORY_COUNT_FORMS: Record<ItemCategory, [string, string]> = {
  kirja: ['kirja', 'kirjaa'],
  pokkari: ['pokkari', 'pokkaria'],
  cd: ['CD', 'CD:tä'],
  dvd: ['DVD', 'DVD:tä'],
  bluray: ['Blu-ray', 'Blu-rayta'],
  manga: ['manga', 'mangaa'],
  sarjakuva: ['sarjakuva', 'sarjakuvaa'],
};

/** "1 osuma" / "3 osumaa"; Finnish uses the partitive for every count but 1. */
export function countLabel(count: number, singular: string, partitive: string) {
  return `${count} ${count === 1 ? singular : partitive}`;
}

export function categoryCountLabel(category: string, count: number): string {
  if (!isItemCategory(category))
    return countLabel(count, 'nimike', 'nimikettä');
  const [singular, partitive] = CATEGORY_COUNT_FORMS[category];
  return countLabel(count, singular, partitive);
}

/** Single-item category name for badges ("Kirja", not "Kirjat"). */
export function categoryShortLabel(category: string): string {
  return isItemCategory(category) ? CATEGORY_SHORT[category] : category;
}
