import { NextRequest, NextResponse } from 'next/server';
import { requireAllowedUser } from '@/lib/apiAuth';
import { coversBucketName, storeCover } from '@/lib/coverStorage';

export async function POST(request: NextRequest) {
  const auth = await requireAllowedUser(request);
  if ('error' in auth && auth.error) {
    return auth.error;
  }

  if (!coversBucketName()) {
    return NextResponse.json(
      { error: 'Kansikuvien tallennus ei ole käytössä' },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Virheellinen pyyntö' }, { status: 400 });
  }

  const url = String((body as { url?: unknown }).url ?? '').trim();
  if (!url) {
    return NextResponse.json({ error: 'Osoite puuttuu' }, { status: 400 });
  }

  try {
    const coverUrl = await storeCover(url);
    return NextResponse.json({ coverUrl, sourceUrl: url });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Kuvan tallennus epäonnistui',
      },
      { status: 422 }
    );
  }
}
