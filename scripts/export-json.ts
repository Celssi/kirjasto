import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { initAdmin, loadEnv } from './admin';
import { EDITABLE_FIELDS } from './itemFields';

async function main() {
  loadEnv();
  const outPath = resolve(
    process.argv[2] ||
      `exports/kirjasto-${new Date().toISOString().slice(0, 10)}.json`
  );
  const db = initAdmin();
  const snapshot = await db.collection('items').get();

  const items = snapshot.docs
    .map(doc => {
      const data = doc.data();
      const item: Record<string, unknown> = { id: doc.id };
      for (const field of EDITABLE_FIELDS) {
        item[field] = data[field] ?? null;
      }
      return item;
    })
    .sort(
      (a, b) =>
        String(a.category).localeCompare(String(b.category)) ||
        String(a.title).localeCompare(String(b.title), 'fi')
    );

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(
    outPath,
    `${JSON.stringify({ exportedAt: new Date().toISOString(), items }, null, 2)}\n`
  );
  console.log(`Vietiin ${items.length} nimikettä: ${outPath}`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
