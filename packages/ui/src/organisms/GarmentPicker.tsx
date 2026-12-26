import { categoryLabel, matchesWardrobeQuery } from '@woven/core';
import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';

import { Button } from '../atoms/Button';
import { GarmentPhoto } from '../atoms/GarmentPhoto';
import { Icon } from '../atoms/Icon';
import { Text } from '../atoms/Text';
import { CollectionChipRow } from '../molecules/CollectionChipRow';
import { SearchBar } from '../molecules/SearchBar';
import { cn } from '../utils/cn';

export type PickableGarment = {
  id: string;
  name: string;
  /** Stored (English) names; translated for display. */
  categoryName?: string;
  colorName?: string;
  thumbnailUrl: string | null;
};

export type DragPoint = { x: number; y: number };
export type GarmentDrag = {
  /** Window coordinates of the finger or pointer. */
  onMove: (garment: PickableGarment, at: DragPoint) => void;
  onDrop: (garment: PickableGarment, at: DragPoint) => void;
  onCancel: () => void;
};

const LONG_PRESS_MS = 250;

/** Dragging a tile out: at once with a mouse; after a long press with a finger, so
 *  that a swipe still scrolls the page. */
function useTileDrag(garment: PickableGarment, drag: GarmentDrag | undefined) {
  const armed = useRef(false);
  const [responder] = useState(() => ({ current: { garment, drag } }));
  responder.current = { garment, drag };
  const handlers = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (event, { dx, dy }) => {
          if (!responder.current.drag || Math.abs(dx) + Math.abs(dy) < 4) return false;
          // react-native-web gives mouse events touches too, but keeps the DOM type.
          const isMouse = 'type' in event.nativeEvent && event.nativeEvent.type === 'mousemove';
          return armed.current || isMouse;
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_event, { moveX, moveY }) =>
          responder.current.drag?.onMove(responder.current.garment, { x: moveX, y: moveY }),
        onPanResponderRelease: (_event, { moveX, moveY }) => {
          armed.current = false;
          responder.current.drag?.onDrop(responder.current.garment, { x: moveX, y: moveY });
        },
        onPanResponderTerminate: () => {
          armed.current = false;
          responder.current.drag?.onCancel();
        },
      }),
    [responder],
  );
  return {
    panHandlers: drag ? handlers.panHandlers : undefined,
    arm: () => {
      armed.current = true;
    },
    disarm: () => {
      armed.current = false;
    },
  };
}

/** Garment picture with a check when it's picked. A third of the row or less: put it in a
 *  wrapping row with `-m-base`. */
export function GarmentTile({
  garment,
  selected = false,
  removable = false,
  label,
  onPress,
  drag,
}: {
  garment: PickableGarment;
  selected?: boolean;
  /** Pressing it takes it out: shows a cross. */
  removable?: boolean;
  /** What pressing it does, e.g. "Quitar Abrigo". */
  label: string;
  onPress: () => void;
  drag?: GarmentDrag;
}) {
  const { panHandlers, arm, disarm } = useTileDrag(garment, drag);
  return (
    <View {...panHandlers} className="w-1/3 p-base sm:w-1/4 lg:w-1/5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        onPressIn={disarm}
        onLongPress={drag ? arm : undefined}
        delayLongPress={LONG_PRESS_MS}
        className="gap-base active:opacity-70"
      >
        <View>
          <GarmentPhoto
            uri={garment.thumbnailUrl}
            className={cn(
              'aspect-[3/4] border-2 p-xs',
              selected ? 'border-primary' : 'border-transparent',
            )}
          />
          {selected || removable ? (
            <View
              className={cn(
                'absolute right-xs top-xs h-6 w-6 items-center justify-center rounded-full',
                selected ? 'bg-primary' : 'bg-surface',
              )}
            >
              <Icon
                name={selected ? 'check' : 'close'}
                size={16}
                className={selected ? 'text-on-primary' : 'text-on-surface'}
              />
            </View>
          ) : null}
        </View>
        <Text variant="label-sm" className="text-on-surface" numberOfLines={1}>
          {garment.name}
        </Text>
      </Pressable>
    </View>
  );
}

const ALL = '__all__';
/** Tiles drawn at first and per "Ver más": it isn't virtualized (it lives in a page). */
const PAGE = 30;

export type GarmentPickerProps = {
  title?: string;
  garments: PickableGarment[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  /** Lets the user drag garments out of the picker (Studio). */
  drag?: GarmentDrag;
};

/** The wardrobe to pick from, by category or text; tap to add or remove. */
export function GarmentPicker({
  title = 'Tu armario',
  garments,
  selectedIds,
  onToggle,
  drag,
}: GarmentPickerProps) {
  const [category, setCategory] = useState(ALL);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const categories = [
    ...new Set(garments.map((g) => g.categoryName).filter((name): name is string => !!name)),
  ];
  const matching = garments.filter(
    (g) => (category === ALL || g.categoryName === category) && matchesWardrobeQuery(g, query),
  );

  return (
    <View className="gap-sm">
      <Text variant="title-sm" className="text-on-surface" accessibilityRole="header">
        {title}
      </Text>
      {garments.length > 12 ? (
        <SearchBar placeholder="Busca una prenda…" value={query} onChangeText={setQuery} />
      ) : null}
      {categories.length > 1 ? (
        <CollectionChipRow
          items={[
            { value: ALL, label: 'Todas' },
            ...categories.map((name) => ({ value: name, label: categoryLabel(name) })),
          ]}
          variant="tab"
          selected={category}
          onSelect={setCategory}
        />
      ) : null}
      {matching.length === 0 ? (
        <Text variant="body-md" className="text-on-surface-variant">
          {garments.length === 0
            ? 'Aún no tienes prendas en tu armario.'
            : 'Ninguna prenda coincide.'}
        </Text>
      ) : null}
      <View className="-m-base flex-row flex-wrap">
        {matching.slice(0, limit).map((garment) => {
          const selected = selectedIds.includes(garment.id);
          return (
            <GarmentTile
              key={garment.id}
              garment={garment}
              selected={selected}
              label={`${selected ? 'Quitar' : 'Añadir'} ${garment.name}`}
              onPress={() => onToggle(garment.id)}
              drag={selected ? undefined : drag}
            />
          );
        })}
      </View>
      {matching.length > limit ? (
        <Button
          label={`Ver más (${matching.length - limit})`}
          variant="secondary"
          onPress={() => setLimit(limit + PAGE)}
        />
      ) : null}
    </View>
  );
}
