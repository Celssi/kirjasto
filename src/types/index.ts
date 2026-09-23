import { Timestamp } from 'firebase/firestore';

export const ITEM_CATEGORIES = [
  'kirja',
  'pokkari',
  'cd',
  'dvd',
  'bluray',
  'manga',
  'sarjakuva',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];
export type ItemStatus = 'owned' | 'missing';
export type ViewMode = 'list' | 'editor' | 'viewer';

export interface LibraryItem {
  id: string;
  category: ItemCategory;
  raw: string;
  title: string;
  creator?: string;
  seriesNumber?: string;
  shelfCode?: string;
  originalTitle?: string;
  status: ItemStatus;
  coverUrl?: string;
  year?: number;
  externalUrl?: string;
  description?: string;
  notes?: string;
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface LibraryUser {
  id: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  createdAt: Timestamp;
}

export type ItemInput = Omit<
  LibraryItem,
  'id' | 'createdAt' | 'updatedAt' | 'createdBy'
> & {
  createdBy?: string;
};

export interface Enrichment {
  coverUrl?: string;
  year?: number;
  externalUrl?: string;
  description?: string;
  originalTitle?: string;
}
