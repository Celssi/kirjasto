import { createHash } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';

const USER_AGENT = 'KirjastoPWA/1.0 (https://github.com/Celssi/kirjasto)';
const MAX_BYTES = 8 * 1024 * 1024;
const MIN_BYTES = 1024;
const MAX_REDIRECTS = 3;
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

export function coversBucketName(): string | undefined {
  return process.env.KIRJASTO_COVERS_BUCKET || undefined;
}

function publicPrefix(bucket: string): string {
  return `https://storage.googleapis.com/${bucket}/`;
}

export function isStoredCover(url: string | undefined | null): boolean {
  const bucket = coversBucketName();
  return Boolean(url && bucket && url.startsWith(publicPrefix(bucket)));
}

function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 6) {
    const lower = address.toLowerCase();
    if (lower.startsWith('::ffff:')) return isPrivateAddress(lower.slice(7));
    return (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80')
    );
  }
  const [a, b] = address.split('.').map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

async function assertPublicHttpsUrl(raw: string): Promise<URL> {
  const url = new URL(raw);
  if (url.protocol !== 'https:') {
    throw new Error('Vain https-osoitteet sallitaan');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = isIP(host)
    ? [host]
    : (await lookup(host, { all: true })).map(entry => entry.address);
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw new Error('Osoite ei ole sallittu');
  }
  return url;
}

async function downloadImage(
  raw: string
): Promise<{ data: Buffer; contentType: string }> {
  let url = await assertPublicHttpsUrl(raw);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const response = await fetch(url, {
      redirect: 'manual',
      headers: { 'User-Agent': USER_AGENT, Accept: 'image/*' },
      signal: AbortSignal.timeout(20_000),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) break;
      url = await assertPublicHttpsUrl(new URL(location, url).toString());
      continue;
    }
    if (!response.ok) {
      throw new Error(`Kuvan lataus epäonnistui (${response.status})`);
    }
    const contentType = (response.headers.get('content-type') ?? '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    if (!EXTENSIONS[contentType]) {
      throw new Error('Osoite ei ole kuva');
    }
    const declared = Number(response.headers.get('content-length') ?? 0);
    if (declared > MAX_BYTES) {
      throw new Error('Kuva on liian suuri');
    }
    const data = Buffer.from(await response.arrayBuffer());
    if (data.length > MAX_BYTES) {
      throw new Error('Kuva on liian suuri');
    }
    if (data.length < MIN_BYTES) {
      throw new Error('Kuva on tyhjä');
    }
    return { data, contentType };
  }
  throw new Error('Liian monta uudelleenohjausta');
}

function coversBucket() {
  const name = coversBucketName();
  if (!name) {
    throw new Error('KIRJASTO_COVERS_BUCKET puuttuu');
  }
  if (getApps().length === 0) {
    initializeApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID });
  }
  return getStorage().bucket(name);
}

/**
 * Copies an external cover image into the covers bucket and returns its
 * public URL. Objects are named by content hash, so repeated uploads of the
 * same image reuse one object.
 */
export async function storeCover(sourceUrl: string): Promise<string> {
  if (isStoredCover(sourceUrl)) return sourceUrl;
  const bucket = coversBucket();
  const { data, contentType } = await downloadImage(sourceUrl);
  const hash = createHash('sha256').update(data).digest('hex');
  const path = `covers/${hash}.${EXTENSIONS[contentType]}`;
  const file = bucket.file(path);
  const [exists] = await file.exists();
  if (!exists) {
    await file.save(data, {
      resumable: false,
      contentType,
      metadata: {
        cacheControl: 'public, max-age=31536000, immutable',
        metadata: { sourceUrl },
      },
    });
  }
  return publicPrefix(bucket.name) + path;
}
