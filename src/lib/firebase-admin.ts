import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function initializeFirebaseAdmin() {
  if (getApps().length > 0) {
    return getAuth();
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error(
      'NEXT_PUBLIC_FIREBASE_PROJECT_ID is required for Firebase Admin'
    );
  }

  initializeApp({ projectId });
  return getAuth();
}

export async function verifyIdToken(token: string) {
  const auth = initializeFirebaseAdmin();
  return auth.verifyIdToken(token);
}
