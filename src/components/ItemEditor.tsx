'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  HStack,
  Input,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import { useState } from 'react';
import { auth } from '@/lib/firebase';
import { createItem, updateItem } from '@/lib/firestore';
import { ITEM_CATEGORIES, type ItemCategory, type ItemStatus, type LibraryItem } from '@/types';
import { CATEGORY_LABELS } from '@/lib/categories';
import { Field } from '@/components/ui/field';
import { toaster } from '@/components/ui/toaster-instance';
import type { Enrichment } from '@/types';

interface ItemEditorProps {
  item: LibraryItem | null;
  onSave: (item?: LibraryItem) => void;
  onCancel: () => void;
}

interface FormState {
  category: ItemCategory;
  title: string;
  creator: string;
  year: string;
  originalTitle: string;
  seriesNumber: string;
  shelfCode: string;
  status: ItemStatus;
  coverUrl: string;
  externalUrl: string;
  description: string;
  notes: string;
  raw: string;
}

function toForm(item: LibraryItem | null): FormState {
  return {
    category: item?.category ?? 'kirja',
    title: item?.title ?? '',
    creator: item?.creator ?? '',
    year: item?.year ? String(item.year) : '',
    originalTitle: item?.originalTitle ?? '',
    seriesNumber: item?.seriesNumber ?? '',
    shelfCode: item?.shelfCode ?? '',
    status: item?.status ?? 'owned',
    coverUrl: item?.coverUrl ?? '',
    externalUrl: item?.externalUrl ?? '',
    description: item?.description ?? '',
    notes: item?.notes ?? '',
    raw: item?.raw ?? '',
  };
}

export default function ItemEditor({ item, onSave, onCancel }: ItemEditorProps) {
  const [form, setForm] = useState<FormState>(() => toForm(item));
  const [saving, setSaving] = useState(false);
  const [enriching, setEnriching] = useState(false);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm(current => ({ ...current, [key]: value }));
  };

  const handleEnrich = async () => {
    if (!form.title) {
      toaster.error({
        title: 'Nimi puuttuu',
        description: 'Anna vähintään nimike ennen täydennystä.',
      });
      return;
    }
    setEnriching(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/enrich', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          category: form.category,
          title: form.title,
          creator: form.creator || undefined,
          originalTitle: form.originalTitle || undefined,
          year: form.year ? Number(form.year) : undefined,
        }),
      });
      if (!response.ok) {
        throw new Error('Täydennys epäonnistui');
      }
      const data = (await response.json()) as { enrichment: Enrichment | null };
      if (!data.enrichment) {
        toaster.create({
          title: 'Ei osumaa',
          description: 'Luotettavaa täydennystä ei löytynyt.',
        });
        return;
      }
      setForm(current => ({
        ...current,
        coverUrl: current.coverUrl || data.enrichment?.coverUrl || '',
        year: current.year || (data.enrichment?.year ? String(data.enrichment.year) : ''),
        externalUrl: current.externalUrl || data.enrichment?.externalUrl || '',
        description: current.description || data.enrichment?.description || '',
        originalTitle:
          current.originalTitle || data.enrichment?.originalTitle || '',
      }));
      toaster.success({
        title: 'Täydennetty',
        description: 'Nimikkeen tiedot päivitettiin.',
      });
    } catch {
      toaster.error({
        title: 'Virhe',
        description: 'Täydennys epäonnistui.',
      });
    } finally {
      setEnriching(false);
    }
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toaster.error({
        title: 'Nimi puuttuu',
        description: 'Anna nimike ennen tallennusta.',
      });
      return;
    }
    const user = auth.currentUser;
    if (!user) return;

    setSaving(true);
    try {
      const payload = {
        category: form.category,
        raw: form.raw.trim() || form.title.trim(),
        title: form.title.trim(),
        creator: form.creator.trim() || undefined,
        seriesNumber: form.seriesNumber.trim() || undefined,
        shelfCode: form.shelfCode.trim() || undefined,
        originalTitle: form.originalTitle.trim() || undefined,
        status: form.status,
        coverUrl: form.coverUrl.trim() || undefined,
        year: form.year ? Number(form.year) : undefined,
        externalUrl: form.externalUrl.trim() || undefined,
        description: form.description.trim() || undefined,
        notes: form.notes.trim() || undefined,
        createdBy: item?.createdBy || user.uid,
      };

      if (item) {
        await updateItem(item.id, payload);
      } else {
        await createItem(payload);
      }
      toaster.success({
        title: 'Tallennettu',
        description: 'Nimike tallennettiin kirjastoon.',
      });
      onSave();
    } catch {
      toaster.error({
        title: 'Virhe',
        description: 'Tallennus epäonnistui.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Container maxW="3xl" py={6}>
      <Heading size="lg" mb={6}>
        {item ? 'Muokkaa nimikettä' : 'Lisää nimike'}
      </Heading>
      <Box bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="lg" p={5}>
        <VStack gap={4} align="stretch">
          <Field label="Kategoria">
            <select
              value={form.category}
              onChange={e => setField('category', e.target.value as ItemCategory)}
              style={{
                width: '100%',
                height: '2.5rem',
                borderRadius: '0.375rem',
                border: '1px solid #e2e8f0',
                padding: '0 0.75rem',
              }}
            >
              {ITEM_CATEGORIES.map(category => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nimike">
            <Input
              value={form.title}
              onChange={e => setField('title', e.target.value)}
            />
          </Field>
          <Field label="Tekijä tai artisti">
            <Input
              value={form.creator}
              onChange={e => setField('creator', e.target.value)}
            />
          </Field>
          <HStack gap={4} align="start">
            <Field label="Vuosi">
              <Input
                value={form.year}
                onChange={e => setField('year', e.target.value)}
              />
            </Field>
            <Field label="Tila">
              <select
                value={form.status}
                onChange={e => setField('status', e.target.value as ItemStatus)}
                style={{
                  width: '100%',
                  height: '2.5rem',
                  borderRadius: '0.375rem',
                  border: '1px solid #e2e8f0',
                  padding: '0 0.75rem',
                }}
              >
                <option value="owned">Hyllyssä</option>
                <option value="missing">Puuttuu</option>
              </select>
            </Field>
          </HStack>
          <Field label="Alkuperäinen nimi">
            <Input
              value={form.originalTitle}
              onChange={e => setField('originalTitle', e.target.value)}
            />
          </Field>
          <HStack gap={4} align="start">
            <Field label="Sarjanumero">
              <Input
                value={form.seriesNumber}
                onChange={e => setField('seriesNumber', e.target.value)}
              />
            </Field>
            <Field label="Hyllykoodi">
              <Input
                value={form.shelfCode}
                onChange={e => setField('shelfCode', e.target.value)}
              />
            </Field>
          </HStack>
          <Field label="Kansikuva">
            <Input
              value={form.coverUrl}
              onChange={e => setField('coverUrl', e.target.value)}
            />
          </Field>
          <Field label="Linkki">
            <Input
              value={form.externalUrl}
              onChange={e => setField('externalUrl', e.target.value)}
            />
          </Field>
          <Field label="Kuvaus">
            <Textarea
              value={form.description}
              onChange={e => setField('description', e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Muistiinpanot">
            <Textarea
              value={form.notes}
              onChange={e => setField('notes', e.target.value)}
              rows={3}
            />
          </Field>
          <HStack gap={3} justify="space-between" flexWrap="wrap">
            <Button variant="outline" onClick={handleEnrich} loading={enriching}>
              Täydennä tiedot
            </Button>
            <HStack gap={3}>
              <Button variant="ghost" onClick={onCancel}>
                Peruuta
              </Button>
              <Button colorPalette="teal" onClick={handleSave} loading={saving}>
                Tallenna
              </Button>
            </HStack>
          </HStack>
        </VStack>
      </Box>
    </Container>
  );
}
