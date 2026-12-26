import { type ReactNode, useCallback, useEffect, useRef } from 'react';
import { AccessibilityInfo, ScrollView, View } from 'react-native';

import { Chip, type ChipProps } from '../atoms/Chip';

export type ChipRowItem = {
  value: string;
  label: string;
  /** Optional element before the label (e.g. a color dot). */
  leading?: ReactNode;
};

export type CollectionChipRowProps = {
  /** Plain strings (value = label) or full items. */
  items: (string | ChipRowItem)[];
  /** One value, or several for a multiple choice. */
  selected?: string | string[] | null;
  onSelect?: (value: string) => void;
  variant?: ChipProps['variant'];
  className?: string;
};

// Leaves the previous chip peeking in, so it's clear the row scrolls.
const SCROLL_PEEK = 16;

const toItem = (item: string | ChipRowItem): ChipRowItem =>
  typeof item === 'string' ? { value: item, label: item } : item;

/** Horizontally scrolling row of selectable chips. Scrolls the selected chip
 *  into view when the selection changes (e.g. set programmatically by AI). */
export function CollectionChipRow({
  items,
  selected,
  onSelect,
  variant = 'pill',
  className,
}: CollectionChipRowProps) {
  const scrollRef = useRef<ScrollView>(null);
  const offsets = useRef(new Map<string, number>());
  const reduceMotion = useRef(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      reduceMotion.current = enabled;
    });
  }, []);

  const scrollTo = useCallback((value: string) => {
    const x = offsets.current.get(value);
    if (x === undefined) return;
    scrollRef.current?.scrollTo({
      x: Math.max(0, x - SCROLL_PEEK),
      animated: !reduceMotion.current,
    });
  }, []);

  // Multiple choice: the user is tapping around the row, don't move it under them.
  const single = typeof selected === 'string' ? selected : null;
  const isSelected = (value: string) =>
    Array.isArray(selected) ? selected.includes(value) : value === selected;

  useEffect(() => {
    if (single) scrollTo(single);
  }, [single, scrollTo]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      className={className}
    >
      <View className={variant === 'tab' ? 'flex-row gap-gutter' : 'flex-row gap-xs'}>
        {items.map(toItem).map((item) => (
          <Chip
            key={item.value}
            label={item.label}
            variant={variant}
            leading={item.leading}
            selected={isSelected(item.value)}
            onPress={() => onSelect?.(item.value)}
            onLayout={(event) => {
              offsets.current.set(item.value, event.nativeEvent.layout.x);
              // Selection may arrive before the chips are laid out.
              if (item.value === single) scrollTo(item.value);
            }}
          />
        ))}
      </View>
    </ScrollView>
  );
}
