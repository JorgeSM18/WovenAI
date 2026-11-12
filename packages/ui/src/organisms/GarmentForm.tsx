import {
  categoryLabel,
  colorLabel,
  SEASONS,
  type Category,
  type Color,
  type Season,
} from '@woven/core';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { View } from 'react-native';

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

export type GarmentFormProps = {
  /** Local preview; replaced by the cutout once the background is removed. */
  previewUri: string | null;
  categories: Category[];
  colors: Color[];
  name: string;
  onNameChange: (name: string) => void;
  categoryId: string | null;
  onCategoryChange: (id: string) => void;
  colorId: string | null;
  onColorChange: (id: string) => void;
  season: Season | null;
  onSeasonChange: (season: Season | null) => void;
  /** Omit to hide "Sugerir con IA" (e.g. no uploaded image yet). */
  onSuggest?: () => void;
  isSuggesting?: boolean;
  suggestError?: string | null;
  /** Extra message under the photo (e.g. offline notice). */
  notice?: ReactNode;
  canSave: boolean;
  isSaving: boolean;
  saveError?: string | null;
  onSave: () => void;
};

/** New-garment form: photo, AI suggestion, name, category, color, season. */
export function GarmentForm({
  previewUri,
  categories,
  colors,
  name,
  onNameChange,
  categoryId,
  onCategoryChange,
  colorId,
  onColorChange,
  season,
  onSeasonChange,
  onSuggest,
  isSuggesting = false,
  suggestError,
  notice,
  canSave,
  isSaving,
  saveError,
  onSave,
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

      {onSuggest ? (
        <Button
          label={isSuggesting ? 'Analizando…' : 'Sugerir con IA'}
          variant="secondary"
          disabled={isSuggesting}
          onPress={onSuggest}
        />
      ) : null}
      {suggestError ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {suggestError}
        </Text>
      ) : null}

      <Input
        label="Nombre"
        placeholder="p. ej. Camisa de lino azul"
        value={name}
        onChangeText={onNameChange}
      />

      <Section title="Categoría">
        <CollectionChipRow
          items={categories.map((category) => ({
            value: category.id,
            label: categoryLabel(category.name),
          }))}
          selected={categoryId}
          onSelect={onCategoryChange}
        />
      </Section>

      <Section title="Color">
        <CollectionChipRow
          items={colors.map((color) => ({
            value: color.id,
            label: colorLabel(color.name),
            leading: (
              <View
                className="h-sm w-sm rounded-full border border-outline-variant"
                style={{ backgroundColor: color.hex }}
              />
            ),
          }))}
          selected={colorId}
          onSelect={onColorChange}
        />
      </Section>

      <Section title="Temporada (opcional)">
        <CollectionChipRow
          items={SEASONS}
          selected={season}
          onSelect={(value) => {
            const picked = SEASONS.find((option) => option.value === value)?.value ?? null;
            onSeasonChange(season === picked ? null : picked);
          }}
        />
      </Section>

      {saveError ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {saveError}
        </Text>
      ) : null}

      <Button
        label={isSaving ? 'Guardando…' : 'Guardar prenda'}
        disabled={!canSave || isSaving}
        onPress={onSave}
      />
    </View>
  );
}
