import { LOOK_CANVAS, LOOK_ITEM, matchLabel, placeInLook, type LookPlacement } from '@woven/core';
import { Image } from 'expo-image';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Icon, type IconName } from '../atoms/Icon';
import { IconButton } from '../atoms/IconButton';
import { Input } from '../atoms/Input';
import { ProgressBar } from '../atoms/ProgressBar';
import { Text } from '../atoms/Text';
import { CollectionChipRow } from '../molecules/CollectionChipRow';
import { GarmentPicker, type DragPoint, type PickableGarment } from './GarmentPicker';
import { StudioCanvas, type OutfitCanvasItem } from './OutfitCanvas';

/** Same shape as @woven/core's OutfitReview. */
export type LookReview = {
  score: number;
  verdict: string;
  suggestions: { text: string; garmentId: string | null }[];
  conflicts: string[];
};

/** Live opinion of the look: score, verdict, clashes and what to add. */
export function OutfitMatchPanel({
  review,
  onApply,
}: {
  /** Null until there are at least two garments. */
  review: LookReview | null;
  /** Adds the suggested garment to the look. */
  onApply: (garmentId: string) => void;
}) {
  return (
    <View
      className="gap-sm rounded-xl bg-surface-container-low p-md"
      accessibilityLiveRegion="polite"
    >
      <Text variant="label-caps" className="text-on-surface-variant">
        Estilista
      </Text>
      {!review ? (
        <Text variant="body-md" className="text-on-surface-variant">
          Elige al menos dos prendas y valoraremos cómo combinan.
        </Text>
      ) : (
        <>
          <View className="flex-row items-end justify-between gap-sm">
            <Text variant="title-sm" className="flex-1 text-on-surface">
              {matchLabel(review.score)}
            </Text>
            <Text variant="headline-md" className="text-on-surface">
              {review.score}
              <Text variant="body-md" className="text-on-surface-variant">
                /100
              </Text>
            </Text>
          </View>
          <ProgressBar label="Puntuación del look" value={review.score} />
          <Text variant="body-md" className="text-on-surface">
            {review.verdict}
          </Text>
          {review.conflicts.map((conflict) => (
            <View key={conflict} className="flex-row gap-xs">
              <Icon name="alert-circle-outline" size={18} className="text-error" />
              <Text variant="body-md" className="flex-1 text-error">
                {conflict}
              </Text>
            </View>
          ))}
          {review.suggestions.map(({ text, garmentId }) => (
            <View key={text} className="flex-row items-center gap-xs">
              <Icon name="lightbulb-outline" size={18} className="text-on-surface-variant" />
              <Text variant="body-md" className="flex-1 text-on-surface-variant">
                {text}
              </Text>
              {garmentId ? (
                <Button label="Añadir" variant="secondary" onPress={() => onApply(garmentId)} />
              ) : null}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

type ItemChange = { posX?: number; posY?: number; scale?: number; rotation?: number };

export type LookBuilderProps = {
  /** Garments to pick from. */
  garments: PickableGarment[];
  /** The look: where each garment is, lowest layer first. */
  items: OutfitCanvasItem[];
  onAdd: (id: string, at: LookPlacement) => void;
  onRemove: (id: string) => void;
  /** Pass stable callbacks (a drag in progress restarts if they change). */
  onChange: (id: string, change: ItemChange) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  review: LookReview | null;
  name: string;
  onNameChange: (name: string) => void;
  saveError?: string | null;
  /** Side-by-side (look | opinion + wardrobe) on wide screens. */
  wide?: boolean;
};

const NUDGE = 15;
const TURN = Math.PI / 12;
const ZOOM = 1.15;
const GHOST = { width: 72, height: 98 };

type Box = { x: number; y: number; width: number; height: number };
const measure = (view: View | null) =>
  new Promise<Box>((resolve) => {
    if (!view) resolve({ x: 0, y: 0, width: 0, height: 0 });
    else view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });

/** The Studio: compose a look on the canvas by dragging garments, or with the buttons,
 *  which do the same without dragging. */
export function LookBuilder({
  garments,
  items,
  onAdd,
  onRemove,
  onChange,
  onBringToFront,
  onSendToBack,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  review,
  name,
  onNameChange,
  saveError,
  wide = false,
}: LookBuilderProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = items.find((item) => item.garmentId === selectedId) ?? null;
  const ids = items.map((item) => item.garmentId);

  /** Adds a garment at its flat-lay spot, or centered on `at`. */
  const add = (id: string, at?: { x: number; y: number }) => {
    const garment = garments.find((candidate) => candidate.id === id);
    if (!garment || ids.includes(id)) return;
    const same = garments.filter(
      (other) => ids.includes(other.id) && other.categoryName === garment.categoryName,
    ).length;
    const spot = placeInLook(garment.categoryName, same);
    onAdd(
      id,
      at ? { ...spot, posX: at.x - LOOK_ITEM.width / 2, posY: at.y - LOOK_ITEM.height / 2 } : spot,
    );
    setSelectedId(id);
  };

  // Dragging from the wardrobe: a small copy follows the finger over the whole editor.
  const rootRef = useRef<View>(null);
  const canvasRef = useRef<View>(null);
  const origin = useRef<Box | null>(null);
  const [ghost, setGhost] = useState<{ garment: PickableGarment; x: number; y: number } | null>(
    null,
  );
  const endDrag = () => {
    origin.current = null;
    setGhost(null);
  };
  const drag = {
    onMove: (garment: PickableGarment, at: DragPoint) => {
      const place = (box: Box) => setGhost({ garment, x: at.x - box.x, y: at.y - box.y });
      if (origin.current) {
        place(origin.current);
        return;
      }
      void measure(rootRef.current).then((box) => {
        origin.current = box;
      });
    },
    onDrop: (garment: PickableGarment, at: DragPoint) => {
      endDrag();
      void measure(canvasRef.current).then((box) => {
        const x = at.x - box.x;
        const y = at.y - box.y;
        if (x < 0 || y < 0 || x > box.width || y > box.height) return;
        const ratio = box.width / LOOK_CANVAS.width;
        add(garment.id, { x: x / ratio, y: y / ratio });
      });
    },
    onCancel: endDrag,
  };

  const select = useCallback((id: string) => setSelectedId(id), []);
  const change = (values: ItemChange) => {
    if (selected) onChange(selected.garmentId, values);
  };
  const tool = (icon: IconName, label: string, onPress: () => void, disabled = !selected) => (
    <IconButton
      icon={<Icon name={icon} size={22} />}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
    />
  );

  const board = (
    <View className="gap-sm">
      <View className="flex-row items-center justify-between">
        <Text variant="label-caps" className="text-on-surface-variant">
          Tu look ({items.length})
        </Text>
        <View className="flex-row">
          {tool('undo', 'Deshacer', onUndo, !canUndo)}
          {tool('redo', 'Rehacer', onRedo, !canRedo)}
        </View>
      </View>
      <View>
        <StudioCanvas
          canvasRef={canvasRef}
          items={items}
          selectedId={selectedId}
          onSelect={select}
          onMove={onChange}
        />
        {items.length === 0 ? (
          <View
            className="absolute inset-0 items-center justify-center p-lg"
            style={{ pointerEvents: 'none' }}
          >
            <View className="rounded-lg bg-surface p-sm">
              <Text variant="body-md" className="text-center text-on-surface-variant">
                Toca prendas de tu armario para montar el look, o arrástralas hasta aquí.
              </Text>
            </View>
          </View>
        ) : null}
      </View>
      {items.length > 0 ? (
        <View className="gap-xs">
          <CollectionChipRow
            items={items.map((item) => ({ value: item.garmentId, label: item.name }))}
            selected={selectedId}
            onSelect={setSelectedId}
          />
          <View
            accessibilityLabel={
              selected ? `Colocar ${selected.name}` : 'Selecciona una prenda para colocarla'
            }
            className="flex-row flex-wrap"
          >
            {tool('arrow-left', 'Mover a la izquierda', () =>
              change({ posX: (selected?.posX ?? 0) - NUDGE }),
            )}
            {tool('arrow-right', 'Mover a la derecha', () =>
              change({ posX: (selected?.posX ?? 0) + NUDGE }),
            )}
            {tool('arrow-up', 'Mover arriba', () =>
              change({ posY: (selected?.posY ?? 0) - NUDGE }),
            )}
            {tool('arrow-down', 'Mover abajo', () =>
              change({ posY: (selected?.posY ?? 0) + NUDGE }),
            )}
            {tool('magnify-plus-outline', 'Agrandar', () =>
              change({ scale: (selected?.scale ?? 1) * ZOOM }),
            )}
            {tool('magnify-minus-outline', 'Reducir', () =>
              change({ scale: (selected?.scale ?? 1) / ZOOM }),
            )}
            {tool('rotate-left', 'Girar a la izquierda', () =>
              change({ rotation: (selected?.rotation ?? 0) - TURN }),
            )}
            {tool('rotate-right', 'Girar a la derecha', () =>
              change({ rotation: (selected?.rotation ?? 0) + TURN }),
            )}
            {tool('arrange-bring-to-front', 'Traer al frente', () => {
              if (selected) onBringToFront(selected.garmentId);
            })}
            {tool('arrange-send-to-back', 'Enviar al fondo', () => {
              if (selected) onSendToBack(selected.garmentId);
            })}
            {tool('trash-can-outline', 'Quitar del look', () => {
              if (selected) onRemove(selected.garmentId);
              setSelectedId(null);
            })}
          </View>
          <Input
            label="Nombre del look"
            placeholder="p. ej. Cena de viernes"
            value={name}
            onChangeText={onNameChange}
            maxLength={80}
          />
        </View>
      ) : null}
      {saveError ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {saveError}
        </Text>
      ) : null}
    </View>
  );
  const opinion = <OutfitMatchPanel review={review} onApply={(id) => add(id)} />;
  const picker = (
    <GarmentPicker
      garments={garments}
      selectedIds={ids}
      onToggle={(id) => (ids.includes(id) ? onRemove(id) : add(id))}
      drag={drag}
    />
  );

  return (
    <View ref={rootRef} className="relative">
      {wide ? (
        <View className="flex-row items-start gap-lg">
          <View className="max-w-md flex-1">{board}</View>
          <View className="flex-1 gap-lg">
            {opinion}
            {picker}
          </View>
        </View>
      ) : (
        <View className="gap-lg">
          {board}
          {opinion}
          {picker}
        </View>
      )}
      {ghost ? (
        <View
          className="absolute overflow-hidden rounded-lg border border-primary bg-garment-backdrop opacity-90"
          style={{
            ...GHOST,
            left: ghost.x - GHOST.width / 2,
            top: ghost.y - GHOST.height / 2,
            zIndex: 1000,
            pointerEvents: 'none',
          }}
        >
          {ghost.garment.thumbnailUrl ? (
            <Image
              accessibilityLabel="" // decorative: the name is next to it
              source={{ uri: ghost.garment.thumbnailUrl }}
              contentFit="contain"
              style={{ width: '100%', height: '100%' }}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
