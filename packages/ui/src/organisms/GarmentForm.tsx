import {
  categoryLabel,
  colorLabel,
  fabricLabel,
  PATTERNS,
  SEASONS,
  STYLES,
  type Category,
  type Color,
  type Fabric,
  type Pattern,
  type Season,
} from '@woven/core';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Button } from '../atoms/Button';
import { Input } from '../atoms/Input';
import { Text } from '../atoms/Text';
import { CollectionChipRow } from '../molecules/CollectionChipRow';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-sm">
      <Text variant="label-caps" className="text-on-surface-variant">
        {title}
      </Text>
      {children}
    </View>
  );
}

const toggled = (values: string[], value: string) =>
  values.includes(value) ? values.filter((v) => v !== value) : [...values, value];

export type GarmentFormFields = {
  name: string;
  categoryId: string | null;
  colorId: string | null;
  season: Season | null;
  pattern: Pattern | null;
  styles: string[];
  fabricIds: string[];
  categories: Category[];
  colors: Color[];
  fabrics: Fabric[];
  onChangeName: (name: string) => void;
  onChangeCategory: (id: string) => void;
  onChangeColor: (id: string) => void;
  onChangeSeason: (season: Season | null) => void;
  onChangePattern: (pattern: Pattern | null) => void;
  onChangeStyles: (styles: string[]) => void;
  onChangeFabrics: (ids: string[]) => void;
};

export type GarmentFormProps = GarmentFormFields & {
  /** Photo of the garment; replaced by the cutout once it's ready. */
  previewUri: string | null;
  /** Message under the photo (see `DraftStageNotice`). */
  notice?: ReactNode;
  saveLabel?: string;
  canSave: boolean;
  isSaving: boolean;
  saveError?: string | null;
  onSave: () => void;
};

/** A garment's attributes, to create it or to edit it. */
export function GarmentForm({
  previewUri,
  notice,
  saveLabel = 'Guardar prenda',
  canSave,
  isSaving,
  saveError,
  onSave,
  ...form
}: GarmentFormProps) {
  return (
    <View className="gap-lg">
      {previewUri ? (
        <View className="aspect-[3/4] w-full overflow-hidden rounded-lg bg-garment-backdrop">
          <Image
            source={{ uri: previewUri }}
            contentFit="contain"
            accessibilityLabel="Foto de la prenda"
            // expo-image isn't NativeWind-interop'd: className would be ignored.
            style={{ width: '100%', height: '100%' }}
          />
        </View>
      ) : null}

      {notice}

      <Input
        label="Nombre"
        placeholder="p. ej. Camisa de lino azul"
        value={form.name}
        onChangeText={form.onChangeName}
        maxLength={80}
      />

      <Section title="Categoría">
        <CollectionChipRow
          items={form.categories.map((category) => ({
            value: category.id,
            label: categoryLabel(category.name),
          }))}
          selected={form.categoryId}
          onSelect={form.onChangeCategory}
        />
      </Section>

      <Section title="Color">
        <CollectionChipRow
          items={form.colors.map((color) => ({
            value: color.id,
            label: colorLabel(color.name),
            leading: (
              <View
                className="h-sm w-sm rounded-full border border-outline-variant"
                style={{ backgroundColor: color.hex }}
              />
            ),
          }))}
          selected={form.colorId}
          onSelect={form.onChangeColor}
        />
      </Section>

      <Section title="Estampado (opcional)">
        <CollectionChipRow
          items={[...PATTERNS]}
          selected={form.pattern}
          onSelect={(value) => {
            const picked = PATTERNS.find((option) => option.value === value)?.value ?? null;
            form.onChangePattern(form.pattern === picked ? null : picked);
          }}
        />
      </Section>

      <Section title="Material (opcional)">
        <CollectionChipRow
          items={form.fabrics.map((fabric) => ({
            value: fabric.id,
            label: fabricLabel(fabric.name),
          }))}
          selected={form.fabricIds}
          onSelect={(id) => form.onChangeFabrics(toggled(form.fabricIds, id))}
        />
      </Section>

      <Section title="Temporada (opcional)">
        <CollectionChipRow
          items={SEASONS}
          selected={form.season}
          onSelect={(value) => {
            const picked = SEASONS.find((option) => option.value === value)?.value ?? null;
            form.onChangeSeason(form.season === picked ? null : picked);
          }}
        />
      </Section>

      <Section title="Estilo (opcional)">
        <CollectionChipRow
          items={[...STYLES]}
          selected={form.styles}
          onSelect={(style) => form.onChangeStyles(toggled(form.styles, style))}
        />
      </Section>

      {saveError ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {saveError}
        </Text>
      ) : null}

      <View className="gap-xs">
        <Button
          label={isSaving ? 'Guardando…' : saveLabel}
          disabled={!canSave || isSaving}
          onPress={onSave}
        />
        {!canSave ? (
          <Text variant="label-sm" className="text-center text-on-surface-variant">
            Pon un nombre y elige categoría y color para guardarla.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const STAGES = {
  uploading: { text: 'Subiendo la foto…', busy: true, retry: null },
  upload_failed: {
    text: 'No se pudo subir la foto. La conservamos aquí: inténtalo cuando tengas conexión.',
    busy: false,
    retry: 'Reintentar subida',
  },
  analysing: {
    text: 'Quitando el fondo y reconociendo la prenda. Puedes ir rellenando o guardarla ya.',
    busy: true,
    retry: null,
  },
  ready: {
    text: 'Revisa lo que hemos detectado y corrige lo que haga falta.',
    busy: false,
    retry: null,
  },
  analysis_failed: {
    text: 'No pudimos analizar la foto. Rellena los datos a mano: el fondo se quitará más tarde.',
    busy: false,
    retry: 'Volver a analizar',
  },
} as const;

/** What is happening with the new garment's photo, with a way to try again. */
export function DraftStageNotice({
  stage,
  onRetry,
}: {
  stage: keyof typeof STAGES;
  onRetry: () => void;
}) {
  const { text, busy, retry } = STAGES[stage];
  return (
    <View className="gap-sm" accessibilityLiveRegion="polite">
      <View className="flex-row items-center gap-sm">
        {busy ? <ActivityIndicator /> : null}
        <Text variant="body-md" className="flex-1 text-on-surface-variant">
          {text}
        </Text>
      </View>
      {retry ? <Button label={retry} variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}
