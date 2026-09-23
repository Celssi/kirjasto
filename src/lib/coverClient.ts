'use client';

import { auth } from '@/lib/firebase';

export interface StoredCover {
  coverUrl: string;
  sourceUrl: string;
}

/**
 * Asks the server to copy an external cover into the covers bucket.
 * Returns null when copying is unavailable or fails, so callers can keep the
 * original URL.
 */
export async function storeCover(url: string): Promise<StoredCover | null> {
  try {
    const token = await auth.currentUser?.getIdToken();
    const response = await fetch('/api/cover', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : '',
      },
      body: JSON.stringify({ url }),
    });
    if (!response.ok) return null;
    return (await response.json()) as StoredCover;
  } catch {
    return null;
  }
}
