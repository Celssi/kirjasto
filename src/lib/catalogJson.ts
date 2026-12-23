import type { ItemCategory, ItemStatus, LibraryItem } from '@/types';

const ITEM_CATEGORIES: readonly ItemCategory[] = [
  'kirja',
  'pokkari',
  'cd',
  'dvd',
  'bluray',
  'manga',
  'sarjakuva',
];

function isItemCategory(value: string): value is ItemCategory {
  return (ITEM_CATEGORIES as readonly string[]).includes(value);
}

export const CATALOG_EXPORT_FIELDS = [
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

export type CatalogExportField = (typeof CATALOG_EXPORT_FIELDS)[number];

export interface CatalogExportItem {
  id: string;
  category: ItemCategory | string | null;
  status: ItemStatus | string | null;
  title: string | null;
  creator: string | null;
  year: number | null;
  originalTitle: string | null;
  seriesNumber: string | null;
  seriesName: string | null;
  shelfCode: string | null;
  barcode: string | null;
  coverUrl: string | null;
  coverSourceUrl: string | null;
  externalUrl: string | null;
  description: string | null;
  notes: string | null;
  raw: string | null;
}

export interface CatalogImportRow {
  id: string | null;
  fields: Partial<Record<CatalogExportField, string | number | null>>;
}

function fieldValue(
  item: LibraryItem,
  field: CatalogExportField
): string | number | null {
  const value = item[field];
  if (value === undefined || value === '') return null;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return value;
  return null;
}

export function toCatalogExportItem(item: LibraryItem): CatalogExportItem {
  const exported = { id: item.id } as CatalogExportItem;
  for (const field of CATALOG_EXPORT_FIELDS) {
    exported[field] = fieldValue(item, field) as never;
  }
  return exported;
}

export function buildCatalogJsonExport(
  items: LibraryItem[],
  exportedAt: Date = new Date()
): string {
  const rows = [...items]
    .map(toCatalogExportItem)
    .sort(
      (a, b) =>
        String(a.category).localeCompare(String(b.category)) ||
        String(a.title).localeCompare(String(b.title), 'fi')
    );
  return `${JSON.stringify({ exportedAt: exportedAt.toISOString(), items: rows }, null, 2)}\n`;
}

function csvEscape(value: string | number | null): string {
  const text = value == null ? '' : String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCatalogCsvExport(items: LibraryItem[]): string {
  const header = ['id', ...CATALOG_EXPORT_FIELDS].join(',');
  const rows = [...items]
    .map(toCatalogExportItem)
    .sort(
      (a, b) =>
        String(a.category).localeCompare(String(b.category)) ||
        String(a.title).localeCompare(String(b.title), 'fi')
    )
    .map(item =>
      ['id', ...CATALOG_EXPORT_FIELDS]
        .map(field => csvEscape(item[field as keyof CatalogExportItem] ?? null))
        .join(',')
    );
  return `${[header, ...rows].join('\n')}\n`;
}

function normalizeImportValue(value: unknown): unknown {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  }
  return value ?? null;
}

function validateImportField(
  field: CatalogExportField,
  value: unknown
): string | null {
  if (value === null) {
    return ['category', 'status', 'title', 'raw'].includes(field)
      ? 'pakollinen kenttä'
      : null;
  }
  if (field === 'category') {
    return typeof value === 'string' && isItemCategory(value)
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
  if (typeof value !== 'string') {
    return 'pitää olla merkkijono';
  }
  return null;
}

export function parseCatalogJsonImport(text: string): {
  rows: CatalogImportRow[];
  errors: string[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { rows: [], errors: ['JSON-tiedostoa ei voitu lukea.'] };
  }

  const rawRows = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as { items?: unknown }).items)
      ? ((parsed as { items: unknown[] }).items ?? [])
      : null;

  if (!rawRows) {
    return {
      rows: [],
      errors: ['JSON-tiedostossa pitää olla items-lista tai taulukko.'],
    };
  }

  const rows: CatalogImportRow[] = [];
  const errors: string[] = [];

  rawRows.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      errors.push(`#${index + 1}: rivi ei ole olio`);
      return;
    }
    const row = entry as Record<string, unknown>;
    const id = typeof row.id === 'string' && row.id ? row.id : null;
    const fields: CatalogImportRow['fields'] = {};
    const label = `#${index + 1} ${String(row.title ?? row.id ?? '')}`;

    for (const field of CATALOG_EXPORT_FIELDS) {
      if (!(field in row)) continue;
      const value = normalizeImportValue(row[field]);
      const problem = validateImportField(field, value);
      if (problem) {
        errors.push(`${label}: ${field} ${problem}`);
        continue;
      }
      fields[field] = value as string | number | null;
    }

    if (!id) {
      if (fields.category == null) errors.push(`${label}: category puuttuu`);
      if (fields.title == null) errors.push(`${label}: title puuttuu`);
    }

    rows.push({ id, fields });
  });

  return { rows, errors };
}
