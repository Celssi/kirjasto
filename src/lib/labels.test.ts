import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  categoryCountLabel,
  categoryShortLabel,
  countLabel,
} from './categories.ts';
import { barcodeValidationError } from './matching.ts';

test('Finnish count labels use singular for 1 and partitive otherwise', () => {
  assert.equal(countLabel(1, 'osuma', 'osumaa'), '1 osuma');
  assert.equal(countLabel(0, 'osuma', 'osumaa'), '0 osumaa');
  assert.equal(categoryCountLabel('kirja', 206), '206 kirjaa');
  assert.equal(categoryCountLabel('kirja', 1), '1 kirja');
  assert.equal(categoryCountLabel('cd', 457), '457 CD:tä');
  assert.equal(categoryCountLabel('dvd', 273), '273 DVD:tä');
  assert.equal(categoryCountLabel('bluray', 133), '133 Blu-rayta');
  assert.equal(categoryCountLabel('manga', 161), '161 mangaa');
  assert.equal(categoryCountLabel('sarjakuva', 45), '45 sarjakuvaa');
  assert.equal(categoryCountLabel('pokkari', 244), '244 pokkaria');
  assert.equal(categoryShortLabel('kirja'), 'Kirja');
});

test('barcode validation explains what is wrong', () => {
  assert.match(barcodeValidationError('abc') ?? '', /vain numeroita/);
  assert.match(barcodeValidationError('') ?? '', /Syötä/);
  assert.match(barcodeValidationError('12345') ?? '', /5 numeroa/);
  assert.match(barcodeValidationError('9789510474328') ?? '', /Tarkistenumero/);
  assert.equal(barcodeValidationError('9789510474327'), null);
  assert.equal(barcodeValidationError('978-951-0-47432-7'), null);
  assert.equal(barcodeValidationError('080442957X'), null);
  assert.match(barcodeValidationError('08X442957X') ?? '', /vain numeroita/);
});
