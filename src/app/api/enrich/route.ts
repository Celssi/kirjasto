import { NextRequest, NextResponse } from 'next/server';
import { requireAllowedUser } from '@/lib/apiAuth';
import { enrichItem } from '@/lib/enrich';
import { isItemCategory } from '@/lib/categories';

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

  const payload = body as {
    category?: string;
    title?: string;
    creator?: string;
    originalTitle?: string;
    year?: number;
  };

  if (
    !payload.title ||
    !payload.category ||
    !isItemCategory(payload.category)
  ) {
    return NextResponse.json({ error: 'Puuttuvat kentät' }, { status: 400 });
  }

  const enrichment = await enrichItem(
    {
      category: payload.category,
      title: payload.title,
      creator: payload.creator,
      originalTitle: payload.originalTitle,
      year: payload.year,
    },
    { tmdbApiKey: process.env.KIRJASTO_TMDB_API_KEY }
  );

  return NextResponse.json({ enrichment });
}
