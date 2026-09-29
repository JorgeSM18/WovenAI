import { Image } from 'expo-image';
import { Pressable, ScrollView, View } from 'react-native';

import { Button } from '../atoms/Button';
import { Icon, type IconName } from '../atoms/Icon';
import { IconButton } from '../atoms/IconButton';
import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';
import { OUTFIT_ITEM_SIZE } from './OutfitCanvas';

const NUDGE = 12;
const SCALE_STEP = 1.15;
const ROTATE_STEP = Math.PI / 12; // 15°

/** Visual box of a garment on the Studio canvas (the gesture wrapper around it
 *  is platform-specific). Same size as OutfitCanvas items. */
export function StudioCanvasItem({
  thumbnailUrl,
  isSelected,
}: {
  thumbnailUrl: string | null;
  isSelected: boolean;
}) {
  return (
    <View
      className={cn(
        'overflow-hidden rounded-lg bg-surface-container',
        isSelected && 'border-2 border-primary',
      )}
      style={{ width: OUTFIT_ITEM_SIZE.width, height: OUTFIT_ITEM_SIZE.height }}
    >
      {thumbnailUrl ? (
        <Image
          source={{ uri: thumbnailUrl }}
          contentFit="cover"
          cachePolicy="memory-disk"
          style={{ width: '100%', height: '100%' }}
        />
      ) : null}
    </View>
  );
}

function ToolButton({
  name,
  label,
  onPress,
  disabled = false,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <IconButton
      icon={<Icon name={name} className={disabled ? 'text-outline' : 'text-on-surface'} />}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
    />
  );
}

export type StudioItemControlsProps = {
  item: { posX: number; posY: number; scale: number; rotation: number };
  onMove: (posX: number, posY: number) => void;
  onScale: (scale: number) => void;
  onRotate: (rotation: number) => void;
  onBringToFront: () => void;
  onRemove: () => void;
};

/** Single-tap controls for the selected canvas item — the accessible
 *  alternative to drag / pinch / rotate (WCAG 2.5.7). */
export function StudioItemControls({
  item,
  onMove,
  onScale,
  onRotate,
  onBringToFront,
  onRemove,
}: StudioItemControlsProps) {
  return (
    <View className="border-t border-outline-variant bg-surface px-md py-sm">
      <Text variant="label-caps" className="text-on-surface-variant">
        Elemento seleccionado
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row items-center">
          <ToolButton
            name="arrow-left"
            label="Mover a la izquierda"
            onPress={() => onMove(item.posX - NUDGE, item.posY)}
          />
          <ToolButton
            name="arrow-right"
            label="Mover a la derecha"
            onPress={() => onMove(item.posX + NUDGE, item.posY)}
          />
          <ToolButton
            name="arrow-up"
            label="Mover arriba"
            onPress={() => onMove(item.posX, item.posY - NUDGE)}
          />
          <ToolButton
            name="arrow-down"
            label="Mover abajo"
            onPress={() => onMove(item.posX, item.posY + NUDGE)}
          />
          <ToolButton
            name="magnify-plus-outline"
            label="Agrandar"
            onPress={() => onScale(item.scale * SCALE_STEP)}
          />
          <ToolButton
            name="magnify-minus-outline"
            label="Reducir"
            onPress={() => onScale(item.scale / SCALE_STEP)}
          />
          <ToolButton
            name="rotate-left"
            label="Girar a la izquierda"
            onPress={() => onRotate(item.rotation - ROTATE_STEP)}
          />
          <ToolButton
            name="rotate-right"
            label="Girar a la derecha"
            onPress={() => onRotate(item.rotation + ROTATE_STEP)}
          />
          <ToolButton
            name="arrange-bring-to-front"
            label="Traer al frente"
            onPress={onBringToFront}
          />
          <ToolButton name="delete-outline" label="Quitar" onPress={onRemove} />
        </View>
      </ScrollView>
    </View>
  );
}

export type OutfitMatchPanelProps = {
  /** Null until analysed; `score: null` means the AI was unavailable. */
  result: { score: number | null; suggestions: string[]; conflicts: string[] } | null;
  isAnalyzing: boolean;
  onAnalyze: () => void;
};

/** "Coherencia del look": AI match score with tips and conflicts. */
export function OutfitMatchPanel({ result, isAnalyzing, onAnalyze }: OutfitMatchPanelProps) {
  return (
    <View className="gap-xs border-t border-outline-variant bg-surface px-md py-sm">
      <View className="flex-row items-center justify-between gap-sm">
        <Text variant="label-caps" className="text-on-surface-variant">
          Coherencia del look
        </Text>
        {result?.score != null ? (
          <Text variant="title-sm" className="text-on-surface">
            Match {result.score}
          </Text>
        ) : (
          <Button
            label={isAnalyzing ? 'Analizando…' : 'Analizar con IA'}
            variant="secondary"
            disabled={isAnalyzing}
            onPress={onAnalyze}
          />
        )}
      </View>
      {result?.score != null ? (
        <>
          {result.suggestions.map((tip, index) => (
            <Text key={`s${index}`} variant="body-md" className="text-on-surface-variant">
              · {tip}
            </Text>
          ))}
          {result.conflicts.map((conflict, index) => (
            <Text key={`c${index}`} variant="body-md" className="text-error">
              · {conflict}
            </Text>
          ))}
        </>
      ) : result ? (
        <Text variant="body-md" className="text-on-surface-variant">
          La IA no está disponible ahora.
        </Text>
      ) : null}
    </View>
  );
}

export type GarmentTrayProps = {
  garments: { id: string; name: string; thumbnailUrl: string | null }[];
  hint: string;
  onAdd: (garmentId: string) => void;
};

/** Studio tray: the wardrobe as small tiles; tap one to add it to the canvas. */
export function GarmentTray({ garments, hint, onAdd }: GarmentTrayProps) {
  return (
    <View className="gap-sm border-t border-outline-variant bg-surface p-md">
      <Text variant="label-caps" className="text-on-surface-variant">
        {hint}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-sm">
          {garments.map((garment) => (
            <Pressable
              key={garment.id}
              accessibilityRole="button"
              accessibilityLabel={`Añadir ${garment.name}`}
              onPress={() => onAdd(garment.id)}
              style={{ width: 72 }}
            >
              <View className="aspect-[3/4] overflow-hidden rounded-lg bg-garment-backdrop">
                {garment.thumbnailUrl ? (
                  <Image
                    source={{ uri: garment.thumbnailUrl }}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                    style={{ width: '100%', height: '100%' }}
                  />
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
