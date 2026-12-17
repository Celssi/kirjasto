import type { BarcodeLookup, ItemCategory } from '@/types';
import { enrichItem } from './enrich';
import {
  isValidBarcode,
  normalizeBarcode,
  sameBarcodeDigits,
  toIsbn13,
} from './matching';

const USER_AGENT = 'KirjastoPWA/1.0 (https://github.com/Celssi/kirjasto)';

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function imageExists(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(4000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

function flipName(name: string): string {
  const cleaned = name.replace(/[,\s]+$/, '').trim();
  const parts = cleaned.split(',').map(part => part.trim());
  if (parts.length === 2 && parts[0] && parts[1]) {
    return `${parts[1]} ${parts[0]}`;
  }
  return cleaned;
}

function parseYear(value?: string): number | undefined {
  const match = value?.match(/\b(1[89]\d{2}|20\d{2})\b/);
  return match ? Number(match[1]) : undefined;
}

function cleanTitle(title: string): string {
  return title
    .replace(/\s*[/:;]\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

interface FinnaRecord {
  id: string;
  title?: string;
  shortTitle?: string;
  nonPresenterAuthors?: { name?: string }[];
  primaryAuthors?: string[];
  presenters?: { presenters?: { name?: string }[] };
  year?: string;
  images?: string[];
  formats?: { value?: string }[];
  summary?: string[];
}

interface FinnaSearch {
  records?: FinnaRecord[];
}

const FINNA_FIELDS = [
  'id',
  'title',
  'shortTitle',
  'nonPresenterAuthors',
  'primaryAuthors',
  'presenters',
  'year',
  'images',
  'formats',
  'summary',
];

function finnaCategory(record: FinnaRecord): ItemCategory | undefined {
  const formats = (record.formats ?? []).map(format => format.value ?? '');
  if (formats.some(format => format.includes('/BluRay/'))) return 'bluray';
  if (formats.some(format => format.startsWith('1/Video/'))) return 'dvd';
  if (formats.some(format => format.startsWith('0/Video/'))) return 'dvd';
  if (formats.some(format => format.startsWith('0/Sound/'))) return 'cd';
  if (formats.some(format => format.startsWith('0/Book/'))) return 'kirja';
  return undefined;
}

function finnaCreator(
  record: FinnaRecord,
  category?: ItemCategory
): string | undefined {
  if (category === 'dvd' || category === 'bluray') return undefined;
  const name =
    record.presenters?.presenters?.[0]?.name ||
    record.nonPresenterAuthors?.[0]?.name ||
    record.primaryAuthors?.[0];
  return name ? flipName(name) : undefined;
}

async function lookupFinna(
  code: string,
  type: 'ISN' | 'AllFields'
): Promise<BarcodeLookup | null> {
  const params = new URLSearchParams({ lookfor: code, type, limit: '3' });
  FINNA_FIELDS.forEach(field => params.append('field[]', field));
  const data = await fetchJson<FinnaSearch>(
    `https://api.finna.fi/api/v1/search?${params.toString()}`
  );
  const records = data?.records ?? [];
  const record =
    records.find(
      candidate =>
        !(candidate.formats ?? []).some(format =>
          (format.value ?? '').includes('eBook')
        )
    ) ?? records[0];
  const title = record?.shortTitle || record?.title;
  if (!record || !title) return null;

  const category = finnaCategory(record);
  return {
    barcode: code,
    source: 'Finna',
    title: cleanTitle(title),
    creator: finnaCreator(record, category),
    category,
    year: parseYear(record.year),
    coverUrl: record.images?.[0]
      ? `https://api.finna.fi${record.images[0]}`
      : undefined,
    description: record.summary?.[0],
    externalUrl: `https://www.finna.fi/Record/${encodeURIComponent(record.id)}`,
  };
}

interface OpenLibraryEdition {
  title?: string;
  subtitle?: string;
  authors?: { key?: string }[];
  publish_date?: string;
  covers?: number[];
  key?: string;
}

async function lookupOpenLibrary(isbn: string): Promise<BarcodeLookup | null> {
  const edition = await fetchJson<OpenLibraryEdition>(
    `https://openlibrary.org/isbn/${isbn}.json`
  );
  if (!edition?.title) return null;

  let creator: string | undefined;
  const authorKey = edition.authors?.[0]?.key;
  if (authorKey) {
    const author = await fetchJson<{ name?: string }>(
      `https://openlibrary.org${authorKey}.json`
    );
    creator = author?.name;
  }

  const coverId = edition.covers?.find(id => id > 0);
  return {
    barcode: isbn,
    source: 'Open Library',
    title: cleanTitle(edition.title),
    creator,
    category: 'kirja',
    year: parseYear(edition.publish_date),
    coverUrl: coverId
      ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
      : undefined,
    externalUrl: edition.key
      ? `https://openlibrary.org${edition.key}`
      : undefined,
  };
}

interface GoogleBooksSearch {
  items?: {
    volumeInfo?: {
      title?: string;
      authors?: string[];
      publishedDate?: string;
      description?: string;
      imageLinks?: { thumbnail?: string };
      infoLink?: string;
    };
  }[];
}

async function lookupGoogleBooks(
  isbn: string,
  apiKey?: string
): Promise<BarcodeLookup | null> {
  const params = new URLSearchParams({ q: `isbn:${isbn}` });
  if (apiKey) params.set('key', apiKey);
  const data = await fetchJson<GoogleBooksSearch>(
    `https://www.googleapis.com/books/v1/volumes?${params.toString()}`
  );
  const info = data?.items?.[0]?.volumeInfo;
  if (!info?.title) return null;
  return {
    barcode: isbn,
    source: 'Google Books',
    title: cleanTitle(info.title),
    creator: info.authors?.[0],
    category: 'kirja',
    year: parseYear(info.publishedDate),
    description: info.description,
    coverUrl: info.imageLinks?.thumbnail?.replace(/^http:/, 'https:'),
    externalUrl: info.infoLink,
  };
}

interface MusicBrainzSearch {
  releases?: {
    id: string;
    title: string;
    date?: string;
    barcode?: string;
    score?: number;
    'artist-credit'?: { name?: string; artist?: { name?: string } }[];
  }[];
}

async function lookupMusicBrainz(code: string): Promise<BarcodeLookup | null> {
  const params = new URLSearchParams({
    query: `barcode:${code}`,
    fmt: 'json',
    limit: '3',
  });
  const data = await fetchJson<MusicBrainzSearch>(
    `https://musicbrainz.org/ws/2/release/?${params.toString()}`
  );
  const release = data?.releases?.find(candidate => {
    const barcode = candidate.barcode;
    if (!barcode) return false;
    return sameBarcodeDigits(barcode, code);
  });
  if (!release) return null;
  const credit = release['artist-credit']?.[0];
  const coverUrl = `https://coverartarchive.org/release/${release.id}/front-250`;
  return {
    barcode: code,
    source: 'MusicBrainz',
    title: release.title,
    creator: credit?.name || credit?.artist?.name,
    category: 'cd',
    year: parseYear(release.date),
    coverUrl: (await imageExists(coverUrl)) ? coverUrl : undefined,
    externalUrl: `https://musicbrainz.org/release/${release.id}`,
  };
}

interface UpcItemDbLookup {
  items?: {
    title?: string;
    category?: string;
    images?: string[];
  }[];
}

function cleanRetailTitle(title: string): string {
  return title
    .split(/\s[-–|]\s|,|\(|\[/)[0]
    .replace(
      /\b(blu-?ray|dvd|4k|ultra hd|uhd|steelbook|special edition)\b/gi,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim();
}

async function lookupUpcItemDb(code: string): Promise<BarcodeLookup | null> {
  const data = await fetchJson<UpcItemDbLookup>(
    `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(code)}`
  );
  const item = data?.items?.[0];
  if (!item?.title) return null;
  const haystack = `${item.title} ${item.category ?? ''}`;
  const category: ItemCategory | undefined = /blu-?ray/i.test(item.title)
    ? 'bluray'
    : /\bdvd\b/i.test(item.title)
      ? 'dvd'
      : /\b(cd|album|music)\b/i.test(haystack)
        ? 'cd'
        : /\bbook\b/i.test(haystack)
          ? 'kirja'
          : undefined;
  const title = cleanRetailTitle(item.title);
  if (!title) return null;
  return {
    barcode: code,
    source: 'UPCitemdb',
    title,
    category,
    coverUrl: item.images?.find(url => url.startsWith('https://')),
  };
}

async function firstHit(
  lookups: (() => Promise<BarcodeLookup | null>)[]
): Promise<BarcodeLookup | null> {
  for (const lookup of lookups) {
    const result = await lookup();
    if (result) return result;
  }
  return null;
}

async function lookupIdentity(
  code: string,
  options: { googleBooksApiKey?: string }
): Promise<BarcodeLookup | null> {
  const isbn = toIsbn13(code);
  if (isbn) {
    return firstHit([
      () => lookupFinna(isbn, 'ISN'),
      () => lookupOpenLibrary(isbn),
      () => lookupGoogleBooks(isbn, options.googleBooksApiKey),
    ]);
  }

  const [musicBrainz, finna] = await Promise.all([
    lookupMusicBrainz(code),
    lookupFinna(code, 'AllFields'),
  ]);
  if (musicBrainz) {
    return {
      ...musicBrainz,
      coverUrl: musicBrainz.coverUrl || finna?.coverUrl,
      description: musicBrainz.description || finna?.description,
    };
  }
  if (finna) return finna;
  return lookupUpcItemDb(code);
}

export async function lookupBarcode(
  rawCode: string,
  options: { tmdbApiKey?: string; googleBooksApiKey?: string } = {}
): Promise<BarcodeLookup | null> {
  const code = normalizeBarcode(rawCode);
  if (!isValidBarcode(code)) return null;

  const identity = await lookupIdentity(code, options);
  if (!identity) return null;

  const needsEnrichment =
    !identity.coverUrl || !identity.year || !identity.description;
  if (!needsEnrichment || !identity.category) return identity;

  const enrichment = await enrichItem(
    {
      category: identity.category,
      title: identity.title,
      creator: identity.creator,
      year: identity.year,
    },
    { tmdbApiKey: options.tmdbApiKey }
  );
  if (!enrichment) return identity;

  return {
    ...identity,
    coverUrl: identity.coverUrl || enrichment.coverUrl,
    year: identity.year || enrichment.year,
    description: identity.description || enrichment.description,
    originalTitle: identity.originalTitle || enrichment.originalTitle,
    externalUrl: identity.externalUrl || enrichment.externalUrl,
  };
}
