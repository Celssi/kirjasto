import type { Enrichment, ItemCategory } from '@/types';

const USER_AGENT = 'KirjastoPWA/1.0 (https://github.com/Celssi/kirjasto)';

export interface EnrichQuery {
  category: ItemCategory;
  title: string;
  creator?: string;
  originalTitle?: string;
  year?: number;
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokens(value: string): string[] {
  return normalize(value)
    .split(' ')
    .filter(token => token.length > 1);
}

function titleMatches(expected: string, candidate: string): boolean {
  const a = normalize(expected);
  const b = normalize(candidate);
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

function creatorMatches(expected: string, candidate: string): boolean {
  const a = normalize(expected);
  const b = normalize(candidate);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const lastA = a.split(' ').slice(-1)[0];
  const lastB = b.split(' ').slice(-1)[0];
  return Boolean(lastA && lastB && lastA === lastB && lastA.length > 2);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchJson<T>(
  url: string,
  init?: RequestInit
): Promise<T | null> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      'User-Agent': USER_AGENT,
      ...init?.headers,
    },
  });
  if (!response.ok) {
    return null;
  }
  return (await response.json()) as T;
}

interface OpenLibraryDoc {
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  key?: string;
}

interface OpenLibrarySearch {
  docs?: OpenLibraryDoc[];
}

async function enrichOpenLibrary(query: EnrichQuery): Promise<Enrichment | null> {
  const searchTitle = query.originalTitle || query.title;
  const params = new URLSearchParams({
    title: searchTitle,
    limit: '8',
  });
  if (query.creator) {
    params.set('author', query.creator);
  }
  const data = await fetchJson<OpenLibrarySearch>(
    `https://openlibrary.org/search.json?${params.toString()}`
  );
  const docs = data?.docs ?? [];
  const match = docs.find(doc => {
    const titleOk = titleMatches(searchTitle, doc.title ?? '');
    const creatorOk = query.creator
      ? (doc.author_name ?? []).some(name => creatorMatches(query.creator!, name))
      : true;
    return titleOk && creatorOk;
  });
  if (!match) return null;

  const enrichment: Enrichment = {};
  if (match.cover_i) {
    enrichment.coverUrl = `https://covers.openlibrary.org/b/id/${match.cover_i}-L.jpg`;
  }
  if (match.first_publish_year) {
    enrichment.year = match.first_publish_year;
  }
  if (match.key) {
    enrichment.externalUrl = `https://openlibrary.org${match.key}`;
  }
  return Object.keys(enrichment).length > 0 ? enrichment : null;
}

interface MusicBrainzRelease {
  id: string;
  title: string;
  date?: string;
  'artist-credit'?: { name?: string; artist?: { name?: string } }[];
}

interface MusicBrainzSearch {
  releases?: MusicBrainzRelease[];
}

async function enrichMusicBrainz(query: EnrichQuery): Promise<Enrichment | null> {
  const terms = [`release:"${query.title.replace(/"/g, '')}"`];
  if (query.creator) {
    terms.push(`artist:"${query.creator.replace(/"/g, '')}"`);
  }
  const params = new URLSearchParams({
    query: terms.join(' AND '),
    fmt: 'json',
    limit: '5',
  });
  const data = await fetchJson<MusicBrainzSearch>(
    `https://musicbrainz.org/ws/2/release/?${params.toString()}`
  );
  await sleep(1100);
  const releases = data?.releases ?? [];
  const match = releases.find(release => {
    const titleOk = titleMatches(query.title, release.title);
    const artistNames = (release['artist-credit'] ?? [])
      .map(credit => credit.name || credit.artist?.name || '')
      .filter(Boolean);
    const creatorOk = query.creator
      ? artistNames.some(name => creatorMatches(query.creator!, name))
      : true;
    return titleOk && creatorOk;
  });
  if (!match) return null;

  const enrichment: Enrichment = {
    externalUrl: `https://musicbrainz.org/release/${match.id}`,
  };
  const year = match.date ? Number(match.date.slice(0, 4)) : undefined;
  if (year && year > 1900) {
    enrichment.year = year;
  }
  enrichment.coverUrl = `https://coverartarchive.org/release/${match.id}/front-250`;
  return enrichment;
}

interface TmdbResult {
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  release_date?: string;
  first_air_date?: string;
}

interface TmdbSearch {
  results?: TmdbResult[];
}

function isLikelySeries(title: string): boolean {
  return /kausi|season/i.test(title);
}

async function enrichTmdb(
  query: EnrichQuery,
  apiKey: string
): Promise<Enrichment | null> {
  const kind = isLikelySeries(query.title) ? 'tv' : 'movie';
  const searchTitle = query.title
    .replace(/,\s*kausi.*$/i, '')
    .replace(/\s*\(\d+\)\s*$/, '')
    .trim();
  const params = new URLSearchParams({
    api_key: apiKey,
    query: searchTitle,
    language: 'fi-FI',
    include_adult: 'false',
  });
  const data = await fetchJson<TmdbSearch>(
    `https://api.themoviedb.org/3/search/${kind}?${params.toString()}`
  );
  const results = data?.results ?? [];
  const match = results.find(result =>
    titleMatches(searchTitle, result.title || result.name || '')
  );
  if (!match) return null;

  const date = match.release_date || match.first_air_date;
  const enrichment: Enrichment = {};
  if (match.poster_path) {
    enrichment.coverUrl = `https://image.tmdb.org/t/p/w342${match.poster_path}`;
  }
  if (date) {
    enrichment.year = Number(date.slice(0, 4));
  }
  if (match.overview) {
    enrichment.description = match.overview;
  }
  if (match.original_title || match.original_name) {
    enrichment.originalTitle = match.original_title || match.original_name;
  }
  return Object.keys(enrichment).length > 0 ? enrichment : null;
}

export async function enrichItem(
  query: EnrichQuery,
  options: { tmdbApiKey?: string } = {}
): Promise<Enrichment | null> {
  try {
    if (query.category === 'cd') {
      return await enrichMusicBrainz(query);
    }
    if (query.category === 'dvd' || query.category === 'bluray') {
      if (!options.tmdbApiKey) return null;
      return await enrichTmdb(query, options.tmdbApiKey);
    }
    return await enrichOpenLibrary(query);
  } catch {
    return null;
  }
}

export function mergeEnrichment<T extends Enrichment>(
  item: T,
  enrichment: Enrichment | null
): T {
  if (!enrichment) return item;
  return {
    ...item,
    coverUrl: item.coverUrl || enrichment.coverUrl,
    year: item.year || enrichment.year,
    externalUrl: item.externalUrl || enrichment.externalUrl,
    description: item.description || enrichment.description,
    originalTitle: item.originalTitle || enrichment.originalTitle,
  };
}
