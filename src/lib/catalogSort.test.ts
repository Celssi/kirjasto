import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CATALOG_SORT_LABELS,
  compareShelfCode,
  shelfCodes,
  sortItems,
} from './catalogSort.ts';
import type { LibraryItem } from '@/types';

function item(partial: Partial<LibraryItem> & { id: string }): LibraryItem {
  return {
    title: 'Nimike',
    shelfCode: undefined,
    ...partial,
  } as LibraryItem;
}

test('shelf sort puts items without a shelf code last', () => {
  const sorted = sortItems(
    [
      item({ id: 'a', title: 'A', shelfCode: '' }),
      item({ id: 'b', title: 'B', shelfCode: 'A2' }),
      item({ id: 'c', title: 'C' }),
      item({ id: 'd', title: 'D', shelfCode: 'B1' }),
    ],
    'shelf'
  );
  assert.deepEqual(
    sorted.map(i => i.id),
    ['b', 'd', 'a', 'c']
  );
});

test('shelf sort orders items within the same shelf code by title', () => {
  const sorted = sortItems(
    [
      item({ id: 'x', title: 'Zorro', shelfCode: 'A1' }),
      item({ id: 'y', title: 'Ananas', shelfCode: 'A1' }),
      item({ id: 'z', title: 'Manga', shelfCode: 'A1' }),
    ],
    'shelf'
  );
  assert.deepEqual(
    sorted.map(i => i.id),
    ['y', 'z', 'x']
  );
});

test('shelf codes are listed once each in alphabetical order', () => {
  const codes = shelfCodes([
    item({ id: '1', shelfCode: 'B2' }),
    item({ id: '2', shelfCode: 'A1' }),
    item({ id: '3', shelfCode: 'B2' }),
    item({ id: '4', shelfCode: '  ' }),
    item({ id: '5' }),
  ]);
  assert.deepEqual(codes, ['A1', 'B2']);
});

test('compareShelfCode uses Finnish collation with numeric ordering', () => {
  const a = item({ id: '1', shelfCode: 'A2' });
  const b = item({ id: '2', shelfCode: 'A10' });
  assert.ok(compareShelfCode(a, b) < 0);
  assert.ok(compareShelfCode(b, a) > 0);
});

test('shelf labels are Finnish', () => {
  assert.equal(CATALOG_SORT_LABELS.shelf, 'Hylly');
});
