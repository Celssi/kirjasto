import { NextRequest, NextResponse } from 'next/server';
import { ALLOWED_EMAILS } from '@/lib/firebase';
import { verifyIdToken } from '@/lib/firebase-admin';

export async function requireAllowedUser(request: NextRequest) {
  const header = request.headers.get('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return {
      error: NextResponse.json(
        { error: 'Kirjautuminen puuttuu' },
        { status: 401 }
      ),
    };
  }

  try {
    const decoded = await verifyIdToken(token);
    const email = decoded.email ?? '';
    if (!email || !ALLOWED_EMAILS.includes(email)) {
      return {
        error: NextResponse.json(
          { error: 'Ei käyttöoikeutta' },
          { status: 403 }
        ),
      };
    }
    return { uid: decoded.uid, email };
  } catch {
    return {
      error: NextResponse.json(
        { error: 'Virheellinen istunto' },
        { status: 401 }
      ),
    };
  }
}
