import type { ItemCategory, LibraryItem } from '@/types';

interface CreatorStats {
  name: string;
  total: number;
  inCategory: number;
}

export function creatorSuggestions(
  items: LibraryItem[],
  category: ItemCategory
): string[] {
  const byKey = new Map<string, CreatorStats>();
  for (const item of items) {
    const name = item.creator?.trim();
    if (!name) continue;
    const key = name.toLocaleLowerCase('fi');
    const stats = byKey.get(key) ?? { name, total: 0, inCategory: 0 };
    stats.total += 1;
    if (item.category === category) stats.inCategory += 1;
    byKey.set(key, stats);
  }
  return [...byKey.values()]
    .sort(
      (a, b) =>
        b.inCategory - a.inCategory ||
        b.total - a.total ||
        a.name.localeCompare(b.name, 'fi')
    )
    .map(stats => stats.name);
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokens(value: string): string[] {
  return normalizeText(value)
    .split(' ')
    .filter(token => token.length > 1);
}

export function titleMatches(expected: string, candidate: string): boolean {
  const a = normalizeText(expected);
  const b = normalizeText(candidate);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.includes(b) || b.includes(a)) return true;
  const aTokens = tokens(expected);
  const bTokens = tokens(candidate);
  if (aTokens.length === 0 || bTokens.length === 0) return false;
  const bSet = new Set(bTokens);
  const overlap = aTokens.filter(token => bSet.has(token)).length;
  return overlap / Math.min(aTokens.length, bTokens.length) >= 0.7;
}

export function creatorMatches(expected: string, candidate: string): boolean {
  const a = normalizeText(expected);
  const b = normalizeText(candidate);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const lastA = a.split(' ').slice(-1)[0];
  const lastB = b.split(' ').slice(-1)[0];
  return Boolean(lastA && lastB && lastA === lastB && lastA.length > 2);
}

export function normalizeBarcode(value: string): string {
  return value.replace(/[^0-9Xx]/g, '').toUpperCase();
}

function isValidIsbn10(code: string): boolean {
  if (!/^\d{9}[\dX]$/.test(code)) return false;
  const sum = code
    .split('')
    .reduce(
      (acc, char, index) =>
        acc + (char === 'X' ? 10 : Number(char)) * (10 - index),
      0
    );
  return sum % 11 === 0;
}

function ean13CheckDigit(first12: string): number {
  const sum = first12
    .split('')
    .reduce((acc, char, index) => acc + Number(char) * (index % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10;
}

function hasValidGtinCheckDigit(code: string): boolean {
  if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) {
    return false;
  }
  const digits = code.split('').map(Number);
  const check = digits.pop();
  if (check === undefined) return false;
  const sum = digits
    .reverse()
    .reduce((acc, digit, index) => acc + digit * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

export function isValidBarcode(code: string): boolean {
  const normalized = normalizeBarcode(code);
  if (/^(\d)\1+$/.test(normalized)) return false;
  return isValidIsbn10(normalized) || hasValidGtinCheckDigit(normalized);
}

const BARCODE_LENGTHS = [8, 10, 12, 13, 14];

/**
 * Why a manually typed code is not a usable EAN/ISBN, in Finnish; null when
 * it is valid. Spaces and hyphens are allowed as separators.
 */
export function barcodeValidationError(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Syötä viivakoodin numerot.';
  if (
    /[^0-9Xx\s-]/.test(trimmed) ||
    /[Xx](?=.)/.test(trimmed.replace(/[\s-]/g, ''))
  ) {
    return 'Koodissa voi olla vain numeroita (ISBN-10:n lopussa myös X).';
  }
  const code = normalizeBarcode(trimmed);
  if (!BARCODE_LENGTHS.includes(code.length)) {
    const n = code.length;
    return `Koodissa on ${n} ${n === 1 ? 'numero' : 'numeroa'}. EAN- ja ISBN-13-koodeissa on 13 numeroa, ISBN-10:ssä 10.`;
  }
  if (!isValidBarcode(code)) {
    return 'Tarkistenumero ei täsmää. Tarkista, että numerot on syötetty oikein.';
  }
  return null;
}

export function sameBarcodeDigits(a: string, b: string): boolean {
  return (
    normalizeBarcode(a).replace(/^0+/, '') ===
    normalizeBarcode(b).replace(/^0+/, '')
  );
}

export function toIsbn13(code: string): string | null {
  const normalized = normalizeBarcode(code);
  if (/^97[89]\d{10}$/.test(normalized)) {
    return ean13CheckDigit(normalized.slice(0, 12)) === Number(normalized[12])
      ? normalized
      : null;
  }
  if (isValidIsbn10(normalized)) {
    const body = `978${normalized.slice(0, 9)}`;
    return `${body}${ean13CheckDigit(body)}`;
  }
  return null;
}

function sameBarcode(a: string, b: string): boolean {
  const left = normalizeBarcode(a);
  const right = normalizeBarcode(b);
  if (!left || !right) return false;
  if (left === right) return true;
  const isbnLeft = toIsbn13(left);
  const isbnRight = toIsbn13(right);
  if (isbnLeft && isbnLeft === isbnRight) return true;
  return sameBarcodeDigits(left, right);
}

export function findLibraryMatches(
  items: LibraryItem[],
  query: { barcode?: string; title?: string; creator?: string },
  limit = 5
): LibraryItem[] {
  const barcode = query.barcode;
  const byBarcode = barcode
    ? items.filter(item => item.barcode && sameBarcode(item.barcode, barcode))
    : [];
  if (byBarcode.length > 0) return byBarcode.slice(0, limit);

  const title = query.title?.trim();
  if (!title) return [];
  const normalizedTitle = normalizeText(title);

  return items
    .filter(item => {
      const itemTitle = normalizeText(item.title);
      const exactTitle =
        itemTitle === normalizedTitle ||
        normalizeText(item.originalTitle ?? '') === normalizedTitle;
      const queryCreator = query.creator;
      const itemCreator = item.creator;
      if (queryCreator && itemCreator) {
        return (
          creatorMatches(queryCreator, itemCreator) &&
          (exactTitle || titleMatches(title, item.title))
        );
      }
      return exactTitle;
    })
    .slice(0, limit);
}
