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

export const CATEGORY_COLORS: Record<ItemCategory, string> = {
  kirja: 'teal',
  pokkari: 'orange',
  cd: 'purple',
  dvd: 'blue',
  bluray: 'cyan',
  manga: 'pink',
  sarjakuva: 'yellow',
};

export function isItemCategory(value: string): value is ItemCategory {
  return value in CATEGORY_LABELS;
}

export function categoryLabel(category: string): string {
  return isItemCategory(category) ? CATEGORY_LABELS[category] : category;
}
