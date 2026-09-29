import { OUTFIT_ITEM_SIZE, StudioCanvasItem } from '@woven/ui';
import type { CanvasItem } from '@woven/store';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

// Same box as every outfit renderer, so saved positions reproduce faithfully.
const { width: ITEM_W, height: ITEM_H } = OUTFIT_ITEM_SIZE;

type Props = {
  item: CanvasItem;
  isSelected: boolean;
  onMove: (garmentId: string, posX: number, posY: number) => void;
  onScale: (garmentId: string, scale: number) => void;
  onRotate: (garmentId: string, rotation: number) => void;
  onSelect: (garmentId: string) => void;
  onRemove: (garmentId: string) => void;
};

/** A garment on the Studio canvas: drag to move, pinch to scale, rotate with two
 *  fingers, tap to select (then use the accessible controls), long press to
 *  remove. Live transform lives in reanimated shared values; committed to the
 *  draft store on gesture end. */
export function DraggableItem({
  item,
  isSelected,
  onMove,
  onScale,
  onRotate,
  onSelect,
  onRemove,
}: Props) {
  const x = useSharedValue(item.posX);
  const y = useSharedValue(item.posY);
  const scale = useSharedValue(item.scale);
  const savedScale = useSharedValue(item.scale);
  const rotation = useSharedValue(item.rotation);
  const savedRotation = useSharedValue(item.rotation);

  const pan = Gesture.Pan()
    .onChange((event) => {
      x.value += event.changeX;
      y.value += event.changeY;
    })
    .onEnd(() => {
      runOnJS(onMove)(item.garmentId, x.value, y.value);
    });

  const pinch = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = savedScale.value * event.scale;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      runOnJS(onScale)(item.garmentId, scale.value);
    });

  const rotate = Gesture.Rotation()
    .onUpdate((event) => {
      rotation.value = savedRotation.value + event.rotation;
    })
    .onEnd(() => {
      savedRotation.value = rotation.value;
      runOnJS(onRotate)(item.garmentId, rotation.value);
    });

  const tap = Gesture.Tap().onEnd(() => {
    runOnJS(onSelect)(item.garmentId);
  });

  const longPress = Gesture.LongPress().onStart(() => {
    runOnJS(onRemove)(item.garmentId);
  });

  const gesture = Gesture.Race(Gesture.Simultaneous(pan, pinch, rotate), longPress, tap);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
      { rotate: `${rotation.value}rad` },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        accessibilityLabel="Prenda en el lienzo"
        style={[
          { position: 'absolute', width: ITEM_W, height: ITEM_H, zIndex: item.zIndex },
          animatedStyle,
        ]}
      >
        <StudioCanvasItem thumbnailUrl={item.thumbnailUrl} isSelected={isSelected} />
      </Animated.View>
    </GestureDetector>
  );
}
