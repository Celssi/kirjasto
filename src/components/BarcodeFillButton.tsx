'use client';

import { useState } from 'react';
import { Button } from '@chakra-ui/react';
import { ScanBarcode } from 'lucide-react';
import { BarcodeScanDialog } from '@/components/BarcodeScanDialog';
import { toaster } from '@/components/ui/toaster-instance';
import { fetchBarcodeLookup, BarcodeLookupError } from '@/lib/barcodeClient';
import { getAllItems } from '@/lib/firestore';
import { findLibraryMatches } from '@/lib/matching';
import type { BarcodeLookup } from '@/types';

interface BarcodeFillButtonProps {
  currentItemId?: string;
  onBarcode: (code: string) => void;
  onLookup: (lookup: BarcodeLookup) => void;
}

async function warnIfDuplicate(code: string, currentItemId?: string) {
  try {
    const items = await getAllItems();
    const duplicate = findLibraryMatches(items, { barcode: code }).find(
      match => match.id !== currentItemId
    );
    if (duplicate) {
      toaster.create({
        type: 'warning',
        title: 'Jo kirjastossa',
        description: `Viivakoodi on jo nimikkeellä ${duplicate.title}.`,
      });
    }
  } catch {
    // Duplicate check is advisory only.
  }
}

export function BarcodeFillButton({
  currentItemId,
  onBarcode,
  onLookup,
}: BarcodeFillButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCode = async (code: string) => {
    onBarcode(code);
    setLoading(true);
    void warnIfDuplicate(code, currentItemId);
    try {
      const lookup = await fetchBarcodeLookup(code);
      if (!lookup) {
        toaster.create({
          title: 'Ei tietoja',
          description:
            'Viivakoodi lisättiin, mutta julkaisun tietoja ei löytynyt.',
        });
        return;
      }
      onLookup(lookup);
      toaster.success({
        title: 'Tiedot haettu',
        description: `${lookup.title} (${lookup.source})`,
      });
    } catch (error) {
      toaster.error({
        title: 'Virhe',
        description:
          error instanceof BarcodeLookupError
            ? error.message
            : 'Viivakoodihaku epäonnistui.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        colorPalette="teal"
        borderRadius="full"
        minH="44px"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        loading={loading}
        loadingText="Haetaan…"
      >
        <ScanBarcode size={16} />
        Skannaa viivakoodi
      </Button>
      <BarcodeScanDialog
        open={open}
        onClose={() => setOpen(false)}
        onCode={code => void handleCode(code)}
      />
    </>
  );
}
