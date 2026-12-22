import { LOOK_CANVAS, LOOK_ITEM } from '@woven/core';
import { Image } from 'expo-image';
import { useMemo, useState, type Ref } from 'react';
import { PanResponder, View, type ViewStyle } from 'react-native';

import { cn } from '../utils/cn';

export type OutfitCanvasItem = {
  garmentId: string;
  /** Read out by screen readers. */
  name: string;
  thumbnailUrl: string | null;
  posX: number;
  posY: number;
  zIndex: number;
  rotation: number;
  scale: number;
};

/** Lowest point of the composition: the canvas grows so nothing is clipped. */
const canvasHeight = (items: OutfitCanvasItem[]) =>
  Math.max(
    LOOK_CANVAS.height,
    ...items.map((item) => item.posY + (LOOK_ITEM.height * (1 + item.scale)) / 2),
  );

const itemStyle = (item: OutfitCanvasItem, ratio: number): ViewStyle => ({
  position: 'absolute',
  left: item.posX * ratio,
  top: item.posY * ratio,
  width: LOOK_ITEM.width * ratio,
  height: LOOK_ITEM.height * ratio,
  zIndex: item.zIndex,
  transform: [{ scale: item.scale }, { rotate: `${item.rotation}rad` }],
});

function Picture({ item }: { item: OutfitCanvasItem }) {
  return item.thumbnailUrl ? (
    <Image
      source={{ uri: item.thumbnailUrl }}
      contentFit="contain"
      cachePolicy="memory-disk"
      accessibilityLabel={item.name}
      style={{ width: '100%', height: '100%' }}
    />
  ) : (
    <View
      accessibilityLabel={item.name}
      className="h-full w-full rounded-lg bg-surface-container-high"
    />
  );
}

export type OutfitCanvasProps = { items: OutfitCanvasItem[]; className?: string };

/** Read-only outfit composition, exactly as the Studio left it, at any width. */
export function OutfitCanvas({ items, className }: OutfitCanvasProps) {
  const [width, setWidth] = useState(0);
  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      className={cn('relative w-full overflow-hidden', className)}
      style={{ aspectRatio: LOOK_CANVAS.width / canvasHeight(items) }}
    >
      {width > 0
        ? items.map((item) => (
            <View key={item.garmentId} style={itemStyle(item, width / LOOK_CANVAS.width)}>
              <Picture item={item} />
            </View>
          ))
        : null}
    </View>
  );
}

// The browser must not scroll the page with the finger that drags a garment.
// `touchAction` is a web-only style that react-native-web passes through.
const DRAGGABLE: ViewStyle & { touchAction: string } = { touchAction: 'none' };

/** Keeps at least half of the garment inside, so it can always be grabbed again. */
const clampX = (x: number) =>
  Math.min(LOOK_CANVAS.width - LOOK_ITEM.width / 2, Math.max(-LOOK_ITEM.width / 2, x));
const clampY = (y: number) =>
  Math.min(LOOK_CANVAS.height - LOOK_ITEM.height / 2, Math.max(-LOOK_ITEM.height / 2, y));

type Move = (garmentId: string, to: { posX: number; posY: number }) => void;

function DraggableItem({
  item,
  ratio,
  selected,
  onSelect,
  onMove,
}: {
  item: OutfitCanvasItem;
  ratio: number;
  selected: boolean;
  onSelect: (garmentId: string) => void;
  onMove: Move;
}) {
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const { garmentId, posX, posY } = item;
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => onSelect(garmentId),
        onPanResponderMove: (_event, { dx, dy }) => setDrag({ x: dx / ratio, y: dy / ratio }),
        onPanResponderRelease: (_event, { dx, dy }) => {
          setDrag({ x: 0, y: 0 });
          // A tap only selects.
          if (Math.abs(dx) + Math.abs(dy) < 4) return;
          onMove(garmentId, { posX: clampX(posX + dx / ratio), posY: clampY(posY + dy / ratio) });
        },
        onPanResponderTerminate: () => setDrag({ x: 0, y: 0 }),
      }),
    [garmentId, posX, posY, ratio, onSelect, onMove],
  );
  const shown = { ...item, posX: clampX(posX + drag.x), posY: clampY(posY + drag.y) };
  return (
    <View
      {...responder.panHandlers}
      testID={`canvas-${garmentId}`}
      style={[itemStyle(shown, ratio), DRAGGABLE]}
      className={cn('rounded-lg border', selected ? 'border-primary' : 'border-transparent')}
    >
      <View className="h-full w-full" style={{ pointerEvents: 'none' }}>
        <Picture item={item} />
      </View>
    </View>
  );
}

export type StudioCanvasProps = {
  items: OutfitCanvasItem[];
  selectedId: string | null;
  onSelect: (garmentId: string) => void;
  onMove: Move;
  /** To know where a garment dragged from the tray is dropped. */
  canvasRef?: Ref<View>;
};

/** The Studio's canvas: drag a garment to move it, tap it to select it. Pass stable
 *  callbacks: a drag in progress restarts if they change. */
export function StudioCanvas({
  items,
  selectedId,
  onSelect,
  onMove,
  canvasRef,
}: StudioCanvasProps) {
  const [width, setWidth] = useState(0);
  return (
    <View
      ref={canvasRef}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      className="relative w-full overflow-hidden rounded-xl border border-outline-variant bg-garment-backdrop"
      style={{ aspectRatio: LOOK_CANVAS.width / canvasHeight(items) }}
    >
      {width > 0
        ? items.map((item) => (
            <DraggableItem
              key={item.garmentId}
              item={item}
              ratio={width / LOOK_CANVAS.width}
              selected={item.garmentId === selectedId}
              onSelect={onSelect}
              onMove={onMove}
            />
          ))
        : null}
    </View>
  );
}
