import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildCatalogCsvExport,
  buildCatalogJsonExport,
  parseCatalogJsonImport,
} from './catalogJson.ts';
import type { LibraryItem } from '@/types';

function item(partial: Partial<LibraryItem> & { id: string }): LibraryItem {
  return {
    category: 'kirja',
    raw: 'Nimike',
    title: 'Nimike',
    status: 'owned',
    createdBy: 'user',
    createdAt: { toDate: () => new Date() } as LibraryItem['createdAt'],
    updatedAt: { toDate: () => new Date() } as LibraryItem['updatedAt'],
    ...partial,
  };
}

test('JSON export includes editable fields and sorts by category then title', () => {
  const json = buildCatalogJsonExport(
    [
      item({ id: 'b', title: 'Ötökkä', category: 'kirja' }),
      item({ id: 'a', title: 'Alku', category: 'cd' }),
    ],
    new Date('2026-12-23T00:00:00.000Z')
  );
  const parsed = JSON.parse(json) as {
    exportedAt: string;
    items: { id: string }[];
  };
  assert.equal(parsed.exportedAt, '2026-12-23T00:00:00.000Z');
  assert.deepEqual(
    parsed.items.map(row => row.id),
    ['a', 'b']
  );
});

test('CSV export writes a header and quoted commas', () => {
  const csv = buildCatalogCsvExport([
    item({ id: '1', title: 'Hyvä, kirja', creator: 'Tekijä' }),
  ]);
  assert.match(csv, /^id,category,status,title/);
  assert.match(csv, /"Hyvä, kirja"/);
});

test('JSON import accepts CLI export shape and rejects unknown categories', () => {
  const ok = parseCatalogJsonImport(
    JSON.stringify({
      items: [{ category: 'kirja', title: 'Uusi', raw: 'Uusi' }],
    })
  );
  assert.equal(ok.errors.length, 0);
  assert.equal(ok.rows[0]?.fields.title, 'Uusi');

  const bad = parseCatalogJsonImport(
    JSON.stringify({ items: [{ category: 'lehti', title: 'X' }] })
  );
  assert.ok(bad.errors.some(error => error.includes('tuntematon kategoria')));
});
