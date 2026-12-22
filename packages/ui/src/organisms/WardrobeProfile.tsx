import { STYLES } from '@woven/core';
import { View } from 'react-native';

import { Chip } from '../atoms/Chip';
import { Icon } from '../atoms/Icon';
import { Text } from '../atoms/Text';

export type StylePreferencesPickerProps = {
  /** Saved tags. */
  tags: { id: string; tag: string }[];
  isBusy?: boolean;
  error?: string | null;
  onAdd: (tag: string) => void;
  onRemove: (id: string) => void;
};

/** The user's styles, which guide "El look de hoy" and the automatic suitcase. */
export function StylePreferencesPicker({
  tags,
  isBusy = false,
  error,
  onAdd,
  onRemove,
}: StylePreferencesPickerProps) {
  const same = (tag: string, option: (typeof STYLES)[number]) =>
    [option.value, option.label].some((name) => name.toLowerCase() === tag.trim().toLowerCase());
  // Tags written by hand in earlier versions stay, and can be removed.
  const others = tags.filter(({ tag }) => !STYLES.some((option) => same(tag, option)));
  return (
    <View className="gap-sm">
      <Text variant="body-md" className="text-on-surface-variant">
        Los tendremos en cuenta al proponerte looks.
      </Text>
      <View className="flex-row flex-wrap gap-sm">
        {STYLES.map((option) => {
          const saved = tags.find(({ tag }) => same(tag, option));
          return (
            <Chip
              key={option.value}
              label={option.label}
              selected={Boolean(saved)}
              disabled={isBusy}
              onPress={() => (saved ? onRemove(saved.id) : onAdd(option.value))}
            />
          );
        })}
        {others.map(({ id, tag }) => (
          <Chip
            key={id}
            label={tag}
            selected
            disabled={isBusy}
            accessibilityLabel={`Quitar ${tag}`}
            onPress={() => onRemove(id)}
          />
        ))}
      </View>
      {error ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** "Tu armario te cuenta": observations about the whole wardrobe. */
export function WardrobeWhispers({ whispers }: { whispers: string[] }) {
  return whispers.length > 0 ? (
    <View className="gap-sm rounded-xl bg-surface-container-low p-md">
      <Text variant="title-sm" className="text-on-surface" accessibilityRole="header">
        Tu armario te cuenta
      </Text>
      {whispers.map((whisper) => (
        <View key={whisper} className="flex-row gap-xs">
          <Icon name="lightbulb-outline" size={18} className="text-on-surface-variant" />
          <Text variant="body-md" className="flex-1 text-on-surface">
            {whisper}
          </Text>
        </View>
      ))}
    </View>
  ) : null;
}
