import { Image } from 'expo-image';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Chip } from '../atoms/Chip';
import { ColorSwatch } from '../atoms/ColorSwatch';
import { Text } from '../atoms/Text';

function Attribute({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between gap-md">
      <Text variant="label-caps" className="text-on-surface-variant">
        {label}
      </Text>
      <Text variant="body-lg" className="flex-1 text-right text-on-surface">
        {value}
      </Text>
    </View>
  );
}

/** Which picture of the garment is shown, and whether it can be switched. */
export type GarmentPhotoState =
  /** The clean cutout exists: the user can go back to the original and return. */
  | { status: 'ready'; showOriginal: boolean }
  /** Its background hasn't been removed yet. */
  | { status: 'pending' }
  | { status: 'none' };

export type GarmentDetailViewProps = {
  name: string;
  /** Signed image URL; the neutral backdrop shows while absent. */
  imageUrl: string | null;
  /** Display labels, already translated by the app. */
  category: string;
  color: string;
  colorHex: string;
  /** Optional attributes with a value (pattern, fabric, season, style). */
  attributes: { label: string; value: string }[];
  /** Formatted "last worn" (e.g. "Hoy", "12 oct", "Nunca"). */
  lastWorn: string;
  photo: GarmentPhotoState;
  onShowOriginal: (showOriginal: boolean) => void;
  onRetryCutout: () => void;
  /** Set when an action (mark worn, delete…) failed. */
  error?: string | null;
  isMarkingWorn?: boolean;
  isDeleting?: boolean;
  isReplacingPhoto?: boolean;
  onMarkWorn: () => void;
  /** Opens the Studio with this garment. */
  onCreateLook: () => void;
  onEdit: () => void;
  onReplacePhoto: () => void;
  /** Ask for confirmation before calling (the dialog lives in the app). */
  onDelete: () => void;
};

/** A garment's detail body: picture on the neutral backdrop, attributes and actions. */
export function GarmentDetailView({
  name,
  imageUrl,
  category,
  color,
  colorHex,
  attributes,
  lastWorn,
  photo,
  onShowOriginal,
  onRetryCutout,
  error,
  isMarkingWorn = false,
  isDeleting = false,
  isReplacingPhoto = false,
  onMarkWorn,
  onCreateLook,
  onEdit,
  onReplacePhoto,
  onDelete,
}: GarmentDetailViewProps) {
  return (
    <View className="gap-lg">
      <View className="gap-sm">
        <View className="aspect-[3/4] w-full overflow-hidden rounded-lg bg-garment-backdrop">
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              contentFit="contain"
              cachePolicy="memory-disk"
              accessibilityLabel={name}
              // expo-image isn't NativeWind-interop'd: className would be ignored.
              style={{ width: '100%', height: '100%' }}
            />
          ) : null}
        </View>
        {photo.status === 'ready' ? (
          <View className="flex-row gap-sm">
            <Chip
              label="Sin fondo"
              className="flex-1"
              selected={!photo.showOriginal}
              onPress={() => onShowOriginal(false)}
            />
            <Chip
              label="Original"
              className="flex-1"
              selected={photo.showOriginal}
              onPress={() => onShowOriginal(true)}
            />
          </View>
        ) : photo.status === 'pending' ? (
          <View className="gap-sm">
            <Text variant="body-md" className="text-on-surface-variant">
              Todavía no hemos quitado el fondo de esta foto. Se hace solo en segundo plano.
            </Text>
            <Button label="Quitar el fondo ahora" variant="secondary" onPress={onRetryCutout} />
          </View>
        ) : null}
      </View>

      <Text variant="headline-md" className="text-on-surface" accessibilityRole="header">
        {name}
      </Text>

      <View className="gap-md">
        <Attribute label="Categoría" value={category} />
        <View className="flex-row items-center justify-between">
          <Text variant="label-caps" className="text-on-surface-variant">
            Color
          </Text>
          <View className="flex-row items-center gap-sm">
            <Text variant="body-lg" className="text-on-surface">
              {color}
            </Text>
            <ColorSwatch color={colorHex} accessibilityLabel={color} disabled />
          </View>
        </View>
        {attributes.map((attribute) => (
          <Attribute key={attribute.label} {...attribute} />
        ))}
        <Attribute label="Última vez usada" value={lastWorn} />
      </View>

      {error ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <View className="gap-sm">
        <Button
          label={isMarkingWorn ? 'Guardando…' : 'Marcar como usada hoy'}
          disabled={isMarkingWorn}
          onPress={onMarkWorn}
        />
        <Button label="Crear un look con ella" variant="secondary" onPress={onCreateLook} />
        <Button label="Editar datos" variant="secondary" onPress={onEdit} />
        <Button
          label={isReplacingPhoto ? 'Subiendo la foto…' : 'Cambiar la foto'}
          variant="secondary"
          disabled={isReplacingPhoto}
          onPress={onReplacePhoto}
        />
        <Button
          label={isDeleting ? 'Eliminando…' : 'Eliminar prenda'}
          variant="secondary"
          disabled={isDeleting}
          onPress={onDelete}
        />
      </View>
    </View>
  );
}
