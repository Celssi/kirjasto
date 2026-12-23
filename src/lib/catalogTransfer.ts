import { getAllItems, getItem, createItem, updateItem } from '@/lib/firestore';
import {
  buildCatalogCsvExport,
  buildCatalogJsonExport,
  parseCatalogJsonImport,
  type CatalogImportRow,
} from '@/lib/catalogJson';
import { downloadBlob } from '@/lib/downloadFile';
import type { ItemCategory, ItemStatus, LibraryItem } from '@/types';

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function exportCatalogJson(): Promise<number> {
  const items = await getAllItems();
  downloadBlob(
    new Blob([buildCatalogJsonExport(items)], {
      type: 'application/json;charset=utf-8',
    }),
    `kirjasto-${todayStamp()}.json`
  );
  return items.length;
}

export async function exportCatalogCsv(): Promise<number> {
  const items = await getAllItems();
  downloadBlob(
    new Blob([buildCatalogCsvExport(items)], {
      type: 'text/csv;charset=utf-8',
    }),
    `kirjasto-${todayStamp()}.csv`
  );
  return items.length;
}

function definedFields(
  fields: CatalogImportRow['fields']
): Partial<LibraryItem> {
  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== null)
  ) as Partial<LibraryItem>;
}

export async function importCatalogJson(
  text: string,
  createdBy: string
): Promise<{ created: number; updated: number }> {
  const { rows, errors } = parseCatalogJsonImport(text);
  if (errors.length > 0) {
    throw new Error(errors.slice(0, 5).join(' '));
  }

  const results = await Promise.all(
    rows.map(async row => {
      if (row.id) {
        const existing = await getItem(row.id);
        if (!existing) {
          throw new Error(`Nimikettä ${row.id} ei löydy kirjastosta.`);
        }
        const updates = definedFields(row.fields);
        if (Object.keys(updates).length > 0) {
          await updateItem(row.id, updates);
          return 'updated' as const;
        }
        return 'skipped' as const;
      }

      const title = String(row.fields.title ?? '');
      await createItem({
        category: row.fields.category as ItemCategory,
        title,
        raw: String(row.fields.raw ?? title),
        status: (row.fields.status as ItemStatus) ?? 'owned',
        createdBy,
        ...definedFields(row.fields),
      });
      return 'created' as const;
    })
  );

  return {
    created: results.filter(result => result === 'created').length,
    updated: results.filter(result => result === 'updated').length,
  };
}
