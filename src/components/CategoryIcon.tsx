'use client';

import {
  Book,
  BookMarked,
  BookOpen,
  Clapperboard,
  Disc,
  Film,
  Layers,
} from 'lucide-react';
import type { ItemCategory } from '@/types';
import { isItemCategory } from '@/lib/categories';

const ICONS: Record<ItemCategory, typeof BookOpen> = {
  kirja: BookOpen,
  pokkari: Book,
  cd: Disc,
  dvd: Film,
  bluray: Clapperboard,
  manga: BookMarked,
  sarjakuva: Layers,
};

export function CategoryIcon({
  category,
  size = 18,
}: {
  category: string;
  size?: number;
}) {
  const Icon = isItemCategory(category) ? ICONS[category] : BookOpen;
  return <Icon size={size} />;
}
