import { Timestamp } from 'firebase-admin/firestore';
import { initAdmin, loadEnv } from './admin';
import {
  coversBucketName,
  isStoredCover,
  storeCover,
} from '../src/lib/coverStorage';

const CONCURRENCY = 4;
const HOST_DELAY_MS = 1100;

const lastRequestByHost = new Map<string, number>();

async function throttle(url: string) {
  const host = new URL(url).hostname;
  for (;;) {
    const wait =
      (lastRequestByHost.get(host) ?? 0) + HOST_DELAY_MS - Date.now();
    if (wait <= 0) break;
    await new Promise(resolve => setTimeout(resolve, wait));
  }
  lastRequestByHost.set(host, Date.now());
}

async function main() {
  loadEnv();
  const apply = process.argv.includes('--apply');
  const bucket = coversBucketName();
  if (!bucket) {
    throw new Error('Aseta KIRJASTO_COVERS_BUCKET .env-tiedostoon');
  }

  const db = initAdmin();
  const snapshot = await db.collection('items').get();
  const pending = snapshot.docs.filter(doc => {
    const url = doc.get('coverUrl');
    return typeof url === 'string' && url && !isStoredCover(url);
  });
  console.log(
    `Nimikkeitä ${snapshot.size}, siirrettäviä kansia ${pending.length} -> gs://${bucket}`
  );
  if (!apply) {
    console.log('Kuivaharjoitus. Aja uudelleen lipulla --apply siirtääksesi.');
    return;
  }

  let done = 0;
  const failures: string[] = [];
  const queue = [...pending];
  const worker = async () => {
    for (let doc = queue.shift(); doc; doc = queue.shift()) {
      const sourceUrl = doc.get('coverUrl') as string;
      try {
        await throttle(sourceUrl);
        const coverUrl = await storeCover(sourceUrl);
        await doc.ref.update({
          coverUrl,
          coverSourceUrl: sourceUrl,
          updatedAt: Timestamp.now(),
        });
      } catch (error) {
        failures.push(
          `${doc.get('title')}: ${error instanceof Error ? error.message : error}`
        );
      }
      done += 1;
      if (done % 50 === 0) console.log(`  ${done}/${pending.length}`);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  console.log(
    `Valmis: siirretty ${pending.length - failures.length}, epäonnistui ${failures.length}.`
  );
  failures.forEach(line => console.log(`  ${line}`));
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
