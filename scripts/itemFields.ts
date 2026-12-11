import { ITEM_CATEGORIES, type ItemCategory } from '../src/types';

export const EDITABLE_FIELDS = [
  'category',
  'status',
  'title',
  'creator',
  'year',
  'originalTitle',
  'seriesNumber',
  'seriesName',
  'shelfCode',
  'barcode',
  'coverUrl',
  'coverSourceUrl',
  'externalUrl',
  'description',
  'notes',
  'raw',
] as const;

export type EditableField = (typeof EDITABLE_FIELDS)[number];

const STRING_FIELDS: EditableField[] = [
  'title',
  'creator',
  'originalTitle',
  'seriesNumber',
  'seriesName',
  'shelfCode',
  'barcode',
  'coverUrl',
  'coverSourceUrl',
  'externalUrl',
  'description',
  'notes',
  'raw',
];

export function validateField(
  field: EditableField,
  value: unknown
): string | null {
  if (value === null) {
    return ['category', 'status', 'title', 'raw'].includes(field)
      ? 'pakollinen kenttä'
      : null;
  }
  if (field === 'category') {
    return ITEM_CATEGORIES.includes(value as ItemCategory)
      ? null
      : `tuntematon kategoria ${String(value)}`;
  }
  if (field === 'status') {
    return value === 'owned' || value === 'missing'
      ? null
      : `tuntematon tila ${String(value)}`;
  }
  if (field === 'year') {
    return Number.isInteger(value) && (value as number) > 1000
      ? null
      : `vuosi ei ole kokonaisluku: ${String(value)}`;
  }
  if (STRING_FIELDS.includes(field) && typeof value !== 'string') {
    return 'pitää olla merkkijono';
  }
  return null;
}
