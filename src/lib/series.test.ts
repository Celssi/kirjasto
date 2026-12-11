import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LibraryItem } from '@/types';
import { findOtherSeriesParts, seriesLabel } from './series.ts';

function item(partial: Partial<LibraryItem> & { id: string }): LibraryItem {
  return {
    id: partial.id,
    category: 'manga',
    raw: partial.id,
    title: partial.id,
    status: 'owned',
    createdBy: 'tester',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...partial,
  } as LibraryItem;
}

test('sama sarjan nimi kokoaa muut osat numerojärjestykseen', () => {
  const parts = [
    item({
      id: 'a',
      title: 'Osa 3',
      seriesName: 'Lehtivelho',
      seriesNumber: '3',
    }),
    item({
      id: 'b',
      title: 'Osa 1',
      seriesName: 'Lehtivelho',
      seriesNumber: '1',
    }),
    item({
      id: 'c',
      title: 'Osa 2',
      seriesName: 'Lehtivelho',
      seriesNumber: '10',
    }),
  ];
  const current = item({
    id: 'd',
    title: 'Osa 4',
    seriesName: 'Lehtivelho',
    seriesNumber: '4',
  });

  const others = findOtherSeriesParts([...parts, current], current);

  assert.deepEqual(
    others.map(part => part.id),
    ['b', 'a', 'c']
  );
});

test('nykyinen nimike ei ole omassa listassaan', () => {
  const current = item({ id: 'current', seriesName: 'Aurora' });
  const others = findOtherSeriesParts([current], current);
  assert.deepEqual(others, []);

  const currentWithOther = item({ id: 'current', seriesName: 'Aurora' });
  const sibling = item({ id: 'sibling', seriesName: 'Aurora' });
  assert.deepEqual(
    findOtherSeriesParts([currentWithOther, sibling], currentWithOther).map(
      part => part.id
    ),
    ['sibling']
  );
});

test('saman tunnisteisen nimikkeen vanha versio jää pois', () => {
  const current = item({ id: 'current', seriesName: 'Aurora' });
  const staleCopy = item({ id: 'current', seriesName: 'Aurora' });
  const blank = item({ id: '', seriesName: 'Aurora' });
  assert.deepEqual(
    findOtherSeriesParts([current, staleCopy, blank], current),
    []
  );
});

test('eri sarjan nimi ei tule mukaan', () => {
  const current = item({ id: 'current', seriesName: 'Aurora' });
  const other = item({ id: 'other', seriesName: 'Aurora 2' });
  const unrelated = item({ id: 'unrelated', seriesName: 'Pimeys' });
  assert.deepEqual(findOtherSeriesParts([other, unrelated], current), []);
});

test('puuttuva sarjan nimi ei ryhmity', () => {
  const current = item({ id: 'current' });
  const named = item({ id: 'named', seriesName: 'Aurora' });
  const numberOnly = item({ id: 'numbered', seriesNumber: '1' });
  assert.deepEqual(findOtherSeriesParts([named, numberOnly], current), []);
  assert.deepEqual(
    findOtherSeriesParts(
      [named, numberOnly],
      item({ id: 'blank', seriesName: '   ' })
    ),
    []
  );
});

test('sarjan nimi on merkkijono vertailussa sellaisenaan', () => {
  const current = item({ id: 'current', seriesName: 'aurora' });
  const upper = item({ id: 'upper', seriesName: 'Aurora' });
  const sameButPadded = item({ id: 'padded', seriesName: '  aurora  ' });
  assert.deepEqual(
    findOtherSeriesParts([upper, sameButPadded], current).map(part => part.id),
    ['padded']
  );
});

test('sarjatieto näkyy nimellä ja numerolla', () => {
  assert.equal(
    seriesLabel({ seriesName: 'Aurora', seriesNumber: '2' }),
    'Aurora #2'
  );
  assert.equal(seriesLabel({ seriesName: 'Aurora' }), 'Aurora');
  assert.equal(seriesLabel({ seriesNumber: '2' }), '#2');
  assert.equal(seriesLabel({}), undefined);
});
