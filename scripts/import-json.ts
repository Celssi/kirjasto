import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { initAdmin, loadEnv } from './admin';
import { EDITABLE_FIELDS, validateField } from './itemFields';

type Row = Record<string, unknown>;

function normalize(value: unknown): unknown {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  }
  return value ?? null;
}

async function main() {
  loadEnv();
  const inPath = process.argv[2];
  const apply = process.argv.includes('--apply');
  if (!inPath || !existsSync(resolve(inPath))) {
    throw new Error(
      'Anna JSON-tiedoston polku: npm run import:json -- <tiedosto> [--apply]'
    );
  }

  const parsed = JSON.parse(readFileSync(resolve(inPath), 'utf8')) as
    { items?: Row[] } | Row[];
  const rows = Array.isArray(parsed) ? parsed : (parsed.items ?? []);

  const db = initAdmin();
  const snapshot = await db.collection('items').get();
  const existing = new Map(snapshot.docs.map(doc => [doc.id, doc.data()]));

  const errors: string[] = [];
  const updates: { id: string; changes: Row }[] = [];
  const creates: Row[] = [];

  rows.forEach((row, index) => {
    const label = `#${index + 1} ${String(row.title ?? row.id ?? '')}`;
    const id = typeof row.id === 'string' && row.id ? row.id : null;
    const current = id ? existing.get(id) : undefined;
    if (id && !current) {
      errors.push(`${label}: id ${id} ei löydy kannasta`);
      return;
    }

    const changes: Row = {};
    for (const field of EDITABLE_FIELDS) {
      if (!(field in row)) continue;
      const value = normalize(row[field]);
      const problem = validateField(field, value);
      if (problem) {
        errors.push(`${label}: ${field} ${problem}`);
        continue;
      }
      if ((current?.[field] ?? null) !== value) {
        changes[field] = value;
      }
    }

    if (!current) {
      for (const field of ['category', 'title'] as const) {
        if (changes[field] == null) errors.push(`${label}: ${field} puuttuu`);
      }
      creates.push(changes);
    } else if (id && Object.keys(changes).length > 0) {
      updates.push({ id, changes });
    }
  });

  if (errors.length > 0) {
    console.error(`Virheitä ${errors.length}, mitään ei tallennettu:`);
    errors.slice(0, 50).forEach(error => console.error(`  ${error}`));
    process.exit(1);
  }

  const changedFields = new Map<string, number>();
  updates.forEach(({ changes }) =>
    Object.keys(changes).forEach(field =>
      changedFields.set(field, (changedFields.get(field) ?? 0) + 1)
    )
  );
  console.log(
    `Rivejä ${rows.length}: päivitettäviä ${updates.length}, uusia ${creates.length}, muuttumattomia ${rows.length - updates.length - creates.length}.`
  );
  console.log('Muuttuvat kentät:', Object.fromEntries(changedFields));

  if (!apply) {
    updates
      .slice(0, 5)
      .forEach(({ id, changes }) => console.log(`  esim. ${id}:`, changes));
    console.log(
      'Kuivaharjoitus. Aja uudelleen lipulla --apply tallentaaksesi.'
    );
    return;
  }

  const now = Timestamp.now();
  let batch = db.batch();
  let pending = 0;
  const flush = async () => {
    if (pending === 0) return;
    await batch.commit();
    batch = db.batch();
    pending = 0;
  };

  for (const { id, changes } of updates) {
    const data = Object.fromEntries(
      Object.entries(changes).map(([key, value]) => [
        key,
        value === null ? FieldValue.delete() : value,
      ])
    );
    batch.update(db.collection('items').doc(id), { ...data, updatedAt: now });
    if (++pending >= 400) await flush();
  }
  for (const changes of creates) {
    const data = Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value !== null)
    );
    batch.set(db.collection('items').doc(), {
      status: 'owned',
      raw: String(changes.title),
      ...data,
      createdBy: 'import',
      createdAt: now,
      updatedAt: now,
    });
    if (++pending >= 400) await flush();
  }
  await flush();
  console.log('Tallennettu.');
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
