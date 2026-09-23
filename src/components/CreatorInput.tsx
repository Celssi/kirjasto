'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { Input } from '@chakra-ui/react';
import { getAllItems } from '@/lib/firestore';
import { creatorSuggestions } from '@/lib/matching';
import type { ItemCategory, LibraryItem } from '@/types';

interface CreatorInputProps {
  value: string;
  category: ItemCategory;
  onChange: (value: string) => void;
}

export function CreatorInput({ value, category, onChange }: CreatorInputProps) {
  const listId = useId();
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const loadingRef = useRef(false);

  const suggestions = useMemo(
    () => (items ? creatorSuggestions(items, category) : []),
    [items, category]
  );

  const loadItems = () => {
    if (items || loadingRef.current) return;
    loadingRef.current = true;
    getAllItems()
      .then(setItems)
      .catch(() => {
        loadingRef.current = false;
      });
  };

  return (
    <>
      <Input
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={loadItems}
        list={listId}
        autoComplete="off"
      />
      <datalist id={listId}>
        {suggestions.map(name => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </>
  );
}
