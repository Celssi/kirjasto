'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { countLabel } from '@/lib/categories';

export function selectedCountLabel(count: number): string {
  return countLabel(count, 'valittu', 'valittua');
}

export function deleteConfirmTitle(count: number): string {
  return count === 1 ? 'Poista nimike' : `Poista ${count} nimikettä`;
}

export function useCatalogSelection() {
  const [active, setActive] = useState(false);
  const [ids, setIds] = useState<Set<string>>(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const start = useCallback((id: string) => {
    setActive(true);
    setIds(prev => new Set(prev).add(id));
  }, []);

  const toggle = useCallback((id: string) => {
    setActive(true);
    setIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setActive(false);
    setIds(new Set());
    setConfirmOpen(false);
  }, []);

  const prune = useCallback((validIds: Iterable<string>) => {
    const allowed = validIds instanceof Set ? validIds : new Set(validIds);
    setIds(prev => {
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        if (allowed.has(id)) next.add(id);
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, []);

  useEffect(() => {
    if (!active || deleting) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') clear();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, deleting, clear]);

  return useMemo(
    () => ({
      active,
      ids,
      confirmOpen,
      setConfirmOpen,
      deleting,
      setDeleting,
      start,
      toggle,
      clear,
      prune,
    }),
    [active, ids, confirmOpen, deleting, start, toggle, clear, prune]
  );
}
