import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Input } from '../atoms/Input';
import { Text } from '../atoms/Text';
import { GarmentPicker, type PickableGarment } from './GarmentPicker';

export type CollectionFormProps = {
  initial?: { name: string; garmentIds: string[] };
  garments: PickableGarment[];
  isSaving: boolean;
  error?: string | null;
  onSave: (input: { name: string; garmentIds: string[] }) => void;
  /** Present when editing one. */
  onDelete?: () => void;
};

/** Creates or edits a collection: its name and its garments. */
export function CollectionForm({
  initial,
  garments,
  isSaving,
  error,
  onSave,
  onDelete,
}: CollectionFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [garmentIds, setGarmentIds] = useState(initial?.garmentIds ?? []);
  return (
    <View className="gap-gutter">
      <Input
        label="Nombre"
        placeholder="p. ej. Cenas con lluvia"
        value={name}
        onChangeText={setName}
        maxLength={60}
      />
      <GarmentPicker
        title={`Prendas (${garmentIds.length})`}
        garments={garments}
        selectedIds={garmentIds}
        onToggle={(id) =>
          setGarmentIds(
            garmentIds.includes(id) ? garmentIds.filter((g) => g !== id) : [...garmentIds, id],
          )
        }
      />
      {error ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <View className="gap-sm">
        <Button
          label={isSaving ? 'Guardando…' : 'Guardar colección'}
          disabled={isSaving || name.trim().length === 0}
          onPress={() => onSave({ name: name.trim(), garmentIds })}
        />
        {onDelete ? (
          <Button
            label="Eliminar colección"
            variant="ghost-danger"
            disabled={isSaving}
            onPress={onDelete}
          />
        ) : null}
      </View>
    </View>
  );
}
