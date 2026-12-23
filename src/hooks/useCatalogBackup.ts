'use client';

import { useRef } from 'react';
import { toaster } from '@/components/ui/toaster-instance';
import {
  exportCatalogCsv,
  exportCatalogJson,
  importCatalogJson,
} from '@/lib/catalogTransfer';

export function useCatalogBackup(
  userId: string | undefined,
  onImported: () => void
) {
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleExportJson = async () => {
    try {
      const count = await exportCatalogJson();
      toaster.success({
        title: 'Viety',
        description:
          count === 1
            ? '1 nimike vietiin JSON-tiedostoon.'
            : `${count} nimikettä vietiin JSON-tiedostoon.`,
      });
    } catch {
      toaster.error({
        title: 'Virhe',
        description: 'JSON-vienti epäonnistui.',
      });
    }
  };

  const handleExportCsv = async () => {
    try {
      const count = await exportCatalogCsv();
      toaster.success({
        title: 'Viety',
        description:
          count === 1
            ? '1 nimike vietiin CSV-tiedostoon.'
            : `${count} nimikettä vietiin CSV-tiedostoon.`,
      });
    } catch {
      toaster.error({
        title: 'Virhe',
        description: 'CSV-vienti epäonnistui.',
      });
    }
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file || !userId) return;
    try {
      const text = await file.text();
      const result = await importCatalogJson(text, userId);
      onImported();
      toaster.success({
        title: 'Tuotu',
        description: `Uusia ${result.created}, päivitettyjä ${result.updated}.`,
      });
    } catch (error) {
      toaster.error({
        title: 'Virhe',
        description:
          error instanceof Error ? error.message : 'JSON-tuonti epäonnistui.',
      });
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  return {
    importInputRef,
    handleExportJson,
    handleExportCsv,
    handleImportFile,
    openImport: () => importInputRef.current?.click(),
  };
}
