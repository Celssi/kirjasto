import type { LibraryItem } from '@/types';

/** Osanumero numeerisesti ensimmäiseksi, muita merkkijonoina aakkosissa. */
export function compareSeriesNumbers(a: string, b: string): number {
  const trimmedA = a.trim();
  const trimmedB = b.trim();
  const numericA = Number(trimmedA);
  const numericB = Number(trimmedB);
  const isNumericA = trimmedA !== '' && Number.isFinite(numericA);
  const isNumericB = trimmedB !== '' && Number.isFinite(numericB);
  if (isNumericA && isNumericB) return numericA - numericB;
  if (isNumericA) return -1;
  if (isNumericB) return 1;
  return trimmedA.localeCompare(trimmedB, 'fi', { numeric: true });
}

function seriesKey(item: LibraryItem): string {
  return (item.seriesName ?? '').trim();
}

/**
 * Muut samassa sarjassa olevat nimikkeet: sama sarjan nimi (trimmattu,
 * kirjainkoko merkitsee), nykyinen nimike pois lukien, osanumeron mukaan
 * järjestyksessä. Nimikkeet, joilta sarjan nimi puuttuu, eivät ryhmity.
 * Saman tunnisteisen nimikkeen vanhat versiot (ja tyhjät tunnisteet) jätetään
 * pois, jotta katalogi ei saa kahta kappaletta samasta osasta.
 */
export function findOtherSeriesParts(
  items: LibraryItem[],
  item: LibraryItem
): LibraryItem[] {
  const key = seriesKey(item);
  if (!key) return [];
  return items
    .filter(other => {
      if (!other.id || other.id === item.id) return false;
      return seriesKey(other) === key;
    })
    .sort((a, b) =>
      compareSeriesNumbers(a.seriesNumber ?? '', b.seriesNumber ?? '')
    );
}

/** `nimi #numero`, kun molemmat on annettu; muuten pelkkä nimi tai numero. */
export function seriesLabel(item: {
  seriesName?: string;
  seriesNumber?: string;
}): string | undefined {
  const name = item.seriesName?.trim();
  const number = item.seriesNumber?.trim();
  if (!name && !number) return undefined;
  if (name && number) return `${name} #${number}`;
  return name || `#${number}`;
}
