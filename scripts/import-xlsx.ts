import { existsSync } from 'node:fs';
import ExcelJS from 'exceljs';
import { Firestore, Timestamp } from 'firebase-admin/firestore';
import { initAdmin, loadEnv } from './admin';
import { enrichItem, mergeEnrichment } from '../src/lib/enrich';
import { importKey, parseRawItem } from '../src/lib/parseItem';
import type { ItemCategory, ItemStatus } from '../src/types';

const SHEET_CATEGORIES: Record<string, ItemCategory> = {
  Kirja: 'kirja',
  Pokkari: 'pokkari',
  CD: 'cd',
  DVD: 'dvd',
  'Blu-ray': 'bluray',
  Manga: 'manga',
  Sarjakuvat: 'sarjakuva',
};

function cellText(value: ExcelJS.CellValue | undefined): string {
  if (value == null) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (typeof value === 'object' && 'text' in value) {
    return String(value.text ?? '').trim();
  }
  return String(value).trim();
}

interface ParsedRow {
  category: ItemCategory;
  raw: string;
  status: ItemStatus;
}

async function readRows(xlsxPath: string): Promise<ParsedRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(xlsxPath);
  const rows: ParsedRow[] = [];

  for (const sheet of workbook.worksheets) {
    const category = SHEET_CATEGORIES[sheet.name];
    if (!category) continue;

    sheet.eachRow((row, rowNumber) => {
      const raw = cellText(row.getCell(1).value);
      if (!raw) return;
      if (
        (category === 'manga' || category === 'sarjakuva') &&
        raw === 'Nimi'
      ) {
        return;
      }
      rows.push({ category, raw, status: 'owned' });

      if (category === 'pokkari') {
        const missingTitle = cellText(row.getCell(2).value);
        if (missingTitle) {
          rows.push({
            category: 'pokkari',
            raw: missingTitle,
            status: 'missing',
          });
        }
      }
      void rowNumber;
    });
  }

  return rows;
}

async function existingKeys(db: Firestore) {
  const snapshot = await db.collection('items').get();
  const keys = new Set<string>();
  snapshot.forEach((doc: { data: () => Record<string, unknown> }) => {
    const data = doc.data();
    if (data.category && data.raw) {
      keys.add(importKey({ category: data.category, raw: data.raw }));
    }
  });
  return keys;
}

async function main() {
  loadEnv();
  const xlsxPath =
    process.argv[2] || '/Users/laurimukkala/Dropbox/levykirjasto.xlsx';
  const createdBy = process.argv[3] || 'import';
  const tmdbApiKey = process.env.KIRJASTO_TMDB_API_KEY;

  if (!existsSync(xlsxPath)) {
    throw new Error(`Excel-tiedostoa ei löydy: ${xlsxPath}`);
  }

  const rows = await readRows(xlsxPath);
  const db = initAdmin();
  const seen = await existingKeys(db);

  const counts = {
    total: rows.length,
    skipped: 0,
    written: 0,
    enriched: 0,
  };

  console.log(
    `Luettu ${rows.length} riviä. Kannassa jo ${seen.size} nimikettä.`
  );

  for (const [index, row] of rows.entries()) {
    const key = importKey(row);
    if (seen.has(key)) {
      counts.skipped += 1;
      continue;
    }

    const parsed = parseRawItem(row.raw, row.category, row.status);
    const enrichment = await enrichItem(parsed, { tmdbApiKey });
    const merged = mergeEnrichment(parsed, enrichment);
    if (enrichment) {
      counts.enriched += 1;
    }

    await db.collection('items').add({
      ...merged,
      createdBy,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    seen.add(key);
    counts.written += 1;

    if ((index + 1) % 25 === 0 || index === rows.length - 1) {
      console.log(
        `${index + 1}/${rows.length} kirjoitettu ${counts.written}, täydennetty ${counts.enriched}, ohitettu ${counts.skipped}`
      );
    }

    if (row.category !== 'cd') {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }

  console.log('Valmis', counts);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
