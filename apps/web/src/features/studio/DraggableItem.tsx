import type { CanvasItem } from '@woven/store';
import { OUTFIT_ITEM_SIZE, StudioCanvasItem } from '@woven/ui';
import { useEffect, useRef, useState } from 'react';
import { View, type PointerEvent as RNPointerEvent } from 'react-native';

type Props = {
  item: CanvasItem;
  isSelected: boolean;
  onMove: (garmentId: string, posX: number, posY: number) => void;
  onSelect: (garmentId: string) => void;
};

// Below this distance a press is a selection, not a drag.
const DRAG_THRESHOLD = 3;

/** A garment on the web Studio canvas: press to select, drag with the mouse, a
 *  finger or a pen (Pointer Events) to move. Scale/rotate use the selected-item
 *  controls (mobile adds pinch/rotate gestures). The live offset is local; the
 *  move is committed to the draft store on release, so each drag is one undo step. */
export function DraggableItem({ item, isSelected, onMove, onSelect }: Props) {
  const [offset, setOffset] = useState({ dx: 0, dy: 0 });
  const stopDrag = useRef<(() => void) | null>(null);

  // Drop the window listeners if the item unmounts mid-drag.
  useEffect(() => () => stopDrag.current?.(), []);

  const startDrag = (event: RNPointerEvent) => {
    onSelect(item.garmentId);
    const origin = {
      x: event.nativeEvent.clientX,
      y: event.nativeEvent.clientY,
      posX: item.posX,
      posY: item.posY,
    };

    // Commit the last *move* delta: pointerup/pointercancel may carry no
    // coordinates (a cancel reports 0,0), so they can't be trusted for position.
    let last = { dx: 0, dy: 0 };
    const move = (e: PointerEvent) => {
      last = { dx: e.clientX - origin.x, dy: e.clientY - origin.y };
      setOffset(last);
    };
    const end = () => {
      stopDrag.current?.();
      setOffset({ dx: 0, dy: 0 });
      if (Math.abs(last.dx) + Math.abs(last.dy) >= DRAG_THRESHOLD) {
        onMove(item.garmentId, origin.posX + last.dx, origin.posY + last.dy);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    stopDrag.current = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      stopDrag.current = null;
    };
  };

  return (
    <View
      onPointerDown={startDrag}
      accessibilityLabel="Prenda en el lienzo"
      className="cursor-grab touch-none select-none active:cursor-grabbing"
      style={{
        position: 'absolute',
        left: item.posX + offset.dx,
        top: item.posY + offset.dy,
        width: OUTFIT_ITEM_SIZE.width,
        height: OUTFIT_ITEM_SIZE.height,
        zIndex: item.zIndex,
        transform: [{ scale: item.scale }, { rotate: `${item.rotation}rad` }],
      }}
    >
      <StudioCanvasItem thumbnailUrl={item.thumbnailUrl} isSelected={isSelected} />
    </View>
  );
}
