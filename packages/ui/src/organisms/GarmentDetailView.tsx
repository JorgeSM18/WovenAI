import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { GarmentPhoto } from '../atoms/GarmentPhoto';
import { Text } from '../atoms/Text';
import { ViewModeToggle } from '../molecules/ViewModeToggle';

function Attribute({
  label,
  value,
  trailing,
}: {
  label: string;
  value: string;
  trailing?: ReactNode;
}) {
  return (
    <View className="flex-row items-center gap-sm border-t border-outline-variant py-sm">
      <Text variant="body-md" className="text-on-surface-variant">
        {label}
      </Text>
      <Text variant="body-md" className="flex-1 text-right text-on-surface">
        {value}
      </Text>
      {trailing}
    </View>
  );
}

const PHOTOS = [
  { value: 'cutout', label: 'Sin fondo' },
  { value: 'original', label: 'Original' },
];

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
    <View className="gap-gutter md:flex-row md:items-start md:gap-lg">
      <View className="gap-sm md:flex-1">
        <GarmentPhoto uri={imageUrl} label={name} className="aspect-[3/4] p-gutter" />
        {photo.status === 'ready' ? (
          <ViewModeToggle
            className="w-full max-w-xs self-center"
            options={PHOTOS}
            value={photo.showOriginal ? 'original' : 'cutout'}
            onChange={(value) => onShowOriginal(value === 'original')}
          />
        ) : photo.status === 'pending' ? (
          <View className="items-start gap-xs">
            <Text variant="body-md" className="text-on-surface-variant">
              Todavía no hemos quitado el fondo de esta foto. Se hace solo en segundo plano.
            </Text>
            <Button label="Quitar el fondo ahora" variant="secondary" onPress={onRetryCutout} />
          </View>
        ) : null}
      </View>

      <View className="gap-gutter md:flex-1">
        <View className="gap-base">
          <Text variant="headline-lg-mobile" className="text-on-surface" accessibilityRole="header">
            {name}
          </Text>
          <Text variant="body-md" className="text-on-surface-variant">
            Última vez usada: {lastWorn}
          </Text>
        </View>

        <View className="gap-xs">
          <Button
            label={isMarkingWorn ? 'Guardando…' : 'Marcar como usada hoy'}
            disabled={isMarkingWorn}
            onPress={onMarkWorn}
          />
          <Button label="Crear un look con ella" variant="secondary" onPress={onCreateLook} />
        </View>
        {error ? (
          <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        <View className="border-b border-outline-variant">
          <Attribute label="Categoría" value={category} />
          <Attribute
            label="Color"
            value={color}
            trailing={
              <View
                className="h-5 w-5 rounded-full border border-outline-variant"
                style={{ backgroundColor: colorHex }}
              />
            }
          />
          {attributes.map((attribute) => (
            <Attribute key={attribute.label} {...attribute} />
          ))}
        </View>

        <View className="-mx-sm flex-row flex-wrap">
          <Button label="Editar datos" variant="ghost" onPress={onEdit} />
          <Button
            label={isReplacingPhoto ? 'Subiendo la foto…' : 'Cambiar la foto'}
            variant="ghost"
            disabled={isReplacingPhoto}
            onPress={onReplacePhoto}
          />
          <Button
            label={isDeleting ? 'Eliminando…' : 'Eliminar prenda'}
            variant="ghost-danger"
            disabled={isDeleting}
            onPress={onDelete}
          />
        </View>
      </View>
    </View>
  );
}
