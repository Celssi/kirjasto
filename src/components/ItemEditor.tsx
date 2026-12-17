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
import { CoverImage } from '@/components/CoverImage';
import { BarcodeFillButton } from '@/components/BarcodeFillButton';
import { CreatorInput } from '@/components/CreatorInput';
import { useId, useRef, useState } from 'react';
import { auth } from '@/lib/firebase';
import { createItem, updateItem } from '@/lib/firestore';
import { storeCover } from '@/lib/coverClient';
import {
  ITEM_CATEGORIES,
  type BarcodeLookup,
  type ItemCategory,
  type ItemDraft,
  type ItemStatus,
  type LibraryItem,
} from '@/types';
import { CATEGORY_SHORT } from '@/lib/categories';
import { normalizeBarcode } from '@/lib/matching';
import { Field } from '@/components/ui/field';
import { toaster } from '@/components/ui/toaster-instance';
import type { Enrichment } from '@/types';

interface ItemEditorProps {
  item: LibraryItem | null;
  draft?: ItemDraft | null;
  onSave: (item?: LibraryItem) => void;
  onCancel: () => void;
}

interface FormState {
  category: ItemCategory;
  title: string;
  creator: string;
  year: string;
  originalTitle: string;
  seriesName: string;
  seriesNumber: string;
  shelfCode: string;
  status: ItemStatus;
  coverUrl: string;
  externalUrl: string;
  description: string;
  notes: string;
  raw: string;
  barcode: string;
}

function toForm(item: LibraryItem | null, draft?: ItemDraft | null): FormState {
  const source = item ?? draft ?? {};
  return {
    category: source.category ?? 'kirja',
    title: source.title ?? '',
    creator: source.creator ?? '',
    year: source.year ? String(source.year) : '',
    originalTitle: source.originalTitle ?? '',
    seriesName: source.seriesName ?? '',
    seriesNumber: item?.seriesNumber ?? '',
    shelfCode: item?.shelfCode ?? '',
    status: item?.status ?? 'owned',
    coverUrl: source.coverUrl ?? '',
    externalUrl: source.externalUrl ?? '',
    description: source.description ?? '',
    notes: item?.notes ?? '',
    raw: item?.raw ?? '',
    barcode: source.barcode ?? '',
  };
}

function mergeLookup(form: FormState, lookup: BarcodeLookup): FormState {
  const isBlank = !form.title.trim();
  return {
    ...form,
    barcode: lookup.barcode,
    category: isBlank && lookup.category ? lookup.category : form.category,
    title: form.title || lookup.title,
    creator: form.creator || lookup.creator || '',
    year: form.year || (lookup.year ? String(lookup.year) : ''),
    originalTitle: form.originalTitle || lookup.originalTitle || '',
    coverUrl: form.coverUrl || lookup.coverUrl || '',
    externalUrl: form.externalUrl || lookup.externalUrl || '',
    description: form.description || lookup.description || '',
  };
}

type SetField = <K extends keyof FormState>(
  key: K,
  value: FormState[K]
) => void;

function ItemFormFields({
  form,
  setField,
}: {
  form: FormState;
  setField: SetField;
}) {
  const categoryId = useId();
  const statusId = useId();
  return (
    <>
      <Field label="Kategoria" ids={{ control: categoryId }}>
        <select
          id={categoryId}
          value={form.category}
          onChange={e => setField('category', e.target.value as ItemCategory)}
          style={{
            width: '100%',
            height: '2.75rem',
            borderRadius: '0.75rem',
            border: '1px solid #a8a29e',
            padding: '0 0.75rem',
            background: '#fffdf9',
          }}
        >
          {ITEM_CATEGORIES.map(category => (
            <option key={category} value={category}>
              {CATEGORY_SHORT[category]}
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
        <CreatorInput
          value={form.creator}
          category={form.category}
          onChange={value => setField('creator', value)}
        />
      </Field>
      <HStack gap={4} align="start">
        <Field label="Vuosi">
          <Input
            value={form.year}
            onChange={e => setField('year', e.target.value)}
          />
        </Field>
        <Field label="Tila" ids={{ control: statusId }}>
          <select
            id={statusId}
            value={form.status}
            onChange={e => setField('status', e.target.value as ItemStatus)}
            style={{
              width: '100%',
              height: '2.75rem',
              borderRadius: '0.75rem',
              border: '1px solid #a8a29e',
              padding: '0 0.75rem',
              background: '#fffdf9',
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
      <Field label="Sarja">
        <Input
          value={form.seriesName}
          onChange={e => setField('seriesName', e.target.value)}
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
      <Field label="Viivakoodi (EAN tai ISBN)">
        <Input
          value={form.barcode}
          onChange={e => setField('barcode', e.target.value)}
          inputMode="numeric"
          autoComplete="off"
        />
      </Field>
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
    </>
  );
}

export default function ItemEditor({
  item,
  draft,
  onSave,
  onCancel,
}: ItemEditorProps) {
  const [form, setForm] = useState<FormState>(() => toForm(item, draft));
  const [saving, setSaving] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const initializedWithoutItem = useRef(!item);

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
        year:
          current.year ||
          (data.enrichment?.year ? String(data.enrichment.year) : ''),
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
    // Olemassa olevan nimikkeen lomake alustetaan kerran nimikkeen tiedoista.
    // Jos lomake on alustettu ilman nimikettä, tyhjät kentät poistaisivat
    // tallennettuja tietoja, joten tallennus estetään.
    if (initializedWithoutItem.current && item) {
      toaster.error({
        title: 'Nimikettä ei ole ladattu',
        description: 'Lataa sivu uudelleen ennen tallennusta.',
      });
      return;
    }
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
      const coverInput = form.coverUrl.trim();
      let coverUrl = coverInput || undefined;
      let coverSourceUrl = item?.coverSourceUrl;
      if (!coverInput) {
        coverSourceUrl = undefined;
      } else if (coverInput !== item?.coverUrl) {
        const stored = await storeCover(coverInput);
        coverUrl = stored?.coverUrl ?? coverInput;
        coverSourceUrl = stored?.sourceUrl;
      }

      const payload = {
        category: form.category,
        raw: form.raw.trim() || form.title.trim(),
        title: form.title.trim(),
        creator: form.creator.trim() || undefined,
        seriesNumber: form.seriesNumber.trim() || undefined,
        seriesName: form.seriesName.trim() || undefined,
        shelfCode: form.shelfCode.trim() || undefined,
        originalTitle: form.originalTitle.trim() || undefined,
        status: form.status,
        coverUrl,
        coverSourceUrl,
        year: form.year ? Number(form.year) : undefined,
        externalUrl: form.externalUrl.trim() || undefined,
        description: form.description.trim() || undefined,
        notes: form.notes.trim() || undefined,
        barcode: normalizeBarcode(form.barcode) || undefined,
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
    <Container maxW="5xl" py={{ base: 4, md: 8 }}>
      <Button
        variant="ghost"
        mb={5}
        minH="44px"
        onClick={onCancel}
        borderRadius="full"
      >
        Peruuta
      </Button>
      <HStack
        justify="space-between"
        align="center"
        mb={6}
        gap={3}
        flexWrap="wrap"
      >
        <Heading as="h1" size="lg">
          {item ? 'Muokkaa nimikettä' : 'Lisää nimike'}
        </Heading>
        <BarcodeFillButton
          currentItemId={item?.id}
          onBarcode={code => setField('barcode', code)}
          onLookup={lookup => setForm(current => mergeLookup(current, lookup))}
        />
      </HStack>
      <Box
        bg="bg.panel"
        borderWidth="1px"
        borderColor="blackAlpha.50"
        borderRadius="3xl"
        p={{ base: 5, md: 8 }}
        shadow="sm"
      >
        <HStack align="start" gap={8} flexWrap="wrap">
          <Box w={{ base: '140px', md: '180px' }} flexShrink={0}>
            <CoverImage
              src={form.coverUrl || undefined}
              alt={
                form.title
                  ? `Kansikuvan esikatselu: ${form.title}`
                  : 'Kansikuvan esikatselu'
              }
              category={form.category}
            />
          </Box>
          <VStack gap={4} align="stretch" flex={1} minW="240px">
            <ItemFormFields form={form} setField={setField} />
            <HStack gap={3} justify="space-between" flexWrap="wrap">
              <Button
                variant="outline"
                onClick={handleEnrich}
                loading={enriching}
                borderRadius="full"
                minH="44px"
              >
                Täydennä tiedot
              </Button>
              <HStack gap={3}>
                <Button
                  variant="ghost"
                  onClick={onCancel}
                  borderRadius="full"
                  minH="44px"
                >
                  Peruuta
                </Button>
                <Button
                  colorPalette="teal"
                  onClick={handleSave}
                  loading={saving}
                  borderRadius="full"
                  minH="44px"
                >
                  Tallenna
                </Button>
              </HStack>
            </HStack>
          </VStack>
        </HStack>
      </Box>
    </Container>
  );
}
