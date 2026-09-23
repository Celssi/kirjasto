'use client';

import { auth } from '@/lib/firebase';
import type { BarcodeLookup } from '@/types';

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'] as const;

export interface BarcodeReader {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

interface NativeBarcodeDetector {
  new (options: { formats: string[] }): BarcodeReader;
  getSupportedFormats(): Promise<string[]>;
}

let wasmConfigured = false;

export async function createBarcodeReader(): Promise<BarcodeReader> {
  const Native = (globalThis as { BarcodeDetector?: NativeBarcodeDetector })
    .BarcodeDetector;
  if (Native) {
    try {
      const supported = await Native.getSupportedFormats();
      const formats = FORMATS.filter(format => supported.includes(format));
      if (formats.includes('ean_13')) {
        return new Native({ formats });
      }
    } catch {
      // Fall through to the WASM reader.
    }
  }

  const { BarcodeDetector, prepareZXingModule } =
    await import('barcode-detector/ponyfill');
  if (!wasmConfigured) {
    prepareZXingModule({
      overrides: {
        locateFile: (path: string, prefix: string) =>
          path.endsWith('.wasm') ? `/wasm/${path}` : prefix + path,
      },
    });
    wasmConfigured = true;
  }
  return new BarcodeDetector({ formats: [...FORMATS] });
}

export class BarcodeLookupError extends Error {}

export async function fetchBarcodeLookup(
  code: string
): Promise<BarcodeLookup | null> {
  const token = await auth.currentUser?.getIdToken();
  const response = await fetch('/api/barcode', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : '',
    },
    body: JSON.stringify({ code }),
  });
  if (response.status === 400) {
    throw new BarcodeLookupError('Viivakoodi ei kelpaa.');
  }
  if (!response.ok) {
    throw new BarcodeLookupError('Viivakoodihaku epäonnistui.');
  }
  const data = (await response.json()) as { result: BarcodeLookup | null };
  return data.result;
}
