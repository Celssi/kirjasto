import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  Timestamp,
  setDoc,
  deleteField,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  ItemCategory,
  ItemStatus,
  LibraryItem,
  LibraryUser,
} from '@/types';
import { isItemCategory } from './categories';

export function formatItemDate(ts: unknown): Date {
  if (ts instanceof Date) return ts;
  if (ts && typeof (ts as { toDate?: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate();
  }
  return new Date();
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

export function normalizeItem(
  data: Record<string, unknown>,
  id: string
): LibraryItem {
  const category = isItemCategory(String(data.category ?? ''))
    ? (data.category as ItemCategory)
    : 'kirja';
  const status: ItemStatus = data.status === 'missing' ? 'missing' : 'owned';

  return {
    id,
    category,
    raw: typeof data.raw === 'string' ? data.raw : '',
    title: typeof data.title === 'string' ? data.title : '',
    creator: optionalString(data.creator),
    seriesNumber: optionalString(data.seriesNumber),
    seriesName: optionalString(data.seriesName),
    shelfCode: optionalString(data.shelfCode),
    originalTitle: optionalString(data.originalTitle),
    status,
    coverUrl: optionalString(data.coverUrl),
    coverSourceUrl: optionalString(data.coverSourceUrl),
    year: optionalNumber(data.year),
    externalUrl: optionalString(data.externalUrl),
    description: optionalString(data.description),
    notes: optionalString(data.notes),
    barcode: optionalString(data.barcode),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdAt: (data.createdAt as Timestamp) ?? Timestamp.now(),
    updatedAt: (data.updatedAt as Timestamp) ?? Timestamp.now(),
  };
}

export const createUser = async (userData: {
  email: string;
  displayName: string;
  photoURL: string | null;
}) => {
  const userRef = doc(db, 'users', userData.email);
  const userDoc = await getDoc(userRef);

  if (!userDoc.exists()) {
    await setDoc(userRef, {
      ...userData,
      createdAt: Timestamp.now(),
    });
  } else {
    await updateDoc(userRef, {
      displayName: userData.displayName,
      photoURL: userData.photoURL,
    });
  }
};

export const getUser = async (email: string): Promise<LibraryUser | null> => {
  const userRef = doc(db, 'users', email);
  const userDoc = await getDoc(userRef);

  if (userDoc.exists()) {
    return {
      id: userDoc.id,
      ...userDoc.data(),
    } as LibraryUser;
  }

  return null;
};

export const createItem = async (
  itemData: Omit<LibraryItem, 'id' | 'createdAt' | 'updatedAt'>
) => {
  const now = Timestamp.now();
  const fields = Object.fromEntries(
    Object.entries(itemData).filter(([, value]) => value !== undefined)
  );
  const docRef = await addDoc(collection(db, 'items'), {
    ...fields,
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
};

export const updateItem = async (
  itemId: string,
  updates: Partial<LibraryItem>
) => {
  const itemRef = doc(db, 'items', itemId);
  const fields = Object.fromEntries(
    Object.entries(updates).map(([key, value]) => [
      key,
      value === undefined ? deleteField() : value,
    ])
  );
  await updateDoc(itemRef, {
    ...fields,
    updatedAt: Timestamp.now(),
  });
};

export const deleteItem = async (itemId: string) => {
  const itemRef = doc(db, 'items', itemId);
  await deleteDoc(itemRef);
};

const DELETE_BATCH_SIZE = 400;

export async function deleteItems(itemIds: string[]) {
  const unique = [...new Set(itemIds.filter(Boolean))];
  for (let index = 0; index < unique.length; index += DELETE_BATCH_SIZE) {
    const batch = writeBatch(db);
    for (const id of unique.slice(index, index + DELETE_BATCH_SIZE)) {
      batch.delete(doc(db, 'items', id));
    }
    await batch.commit();
  }
}

export const getItem = async (itemId: string): Promise<LibraryItem | null> => {
  const itemRef = doc(db, 'items', itemId);
  const itemDoc = await getDoc(itemRef);

  if (itemDoc.exists()) {
    return normalizeItem(itemDoc.data() as Record<string, unknown>, itemDoc.id);
  }

  return null;
};

export const getAllItems = async (): Promise<LibraryItem[]> => {
  const itemsRef = collection(db, 'items');
  const q = query(itemsRef, orderBy('title', 'asc'));
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(d =>
    normalizeItem(d.data() as Record<string, unknown>, d.id)
  );
};

export function filterItems(
  items: LibraryItem[],
  searchTerm: string,
  selectedCategory: string,
  missingOnly: boolean
): LibraryItem[] {
  const term = searchTerm.trim().toLowerCase();
  return items.filter(item => {
    if (selectedCategory && item.category !== selectedCategory) return false;
    if (missingOnly && item.status !== 'missing') return false;
    if (!term) return true;
    const haystack = [
      item.title,
      item.creator,
      item.originalTitle,
      item.seriesName,
      item.shelfCode,
      item.barcode,
      item.raw,
    ]
      .join('\n')
      .toLowerCase();
    return haystack.includes(term);
  });
}
