import { NextRequest, NextResponse } from 'next/server';
import { requireAllowedUser } from '@/lib/apiAuth';
import { lookupBarcode } from '@/lib/barcode';
import { isValidBarcode, normalizeBarcode } from '@/lib/matching';

export async function POST(request: NextRequest) {
  const auth = await requireAllowedUser(request);
  if ('error' in auth && auth.error) {
    return auth.error;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Virheellinen pyyntö' }, { status: 400 });
  }

  const code = normalizeBarcode(
    String((body as { code?: unknown }).code ?? '')
  );
  if (!isValidBarcode(code)) {
    return NextResponse.json(
      { error: 'Viivakoodi ei kelpaa' },
      { status: 400 }
    );
  }

  const tmdbApiKey = process.env.KIRJASTO_TMDB_API_KEY;
  const googleBooksApiKey = process.env.KIRJASTO_GOOGLE_BOOKS_API_KEY;
  const result = await lookupBarcode(code, {
    tmdbApiKey: tmdbApiKey && tmdbApiKey !== 'unset' ? tmdbApiKey : undefined,
    googleBooksApiKey:
      googleBooksApiKey && googleBooksApiKey !== 'unset'
        ? googleBooksApiKey
        : undefined,
  });

  return NextResponse.json({ code, result });
}
