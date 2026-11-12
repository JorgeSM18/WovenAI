import type { ThemePreference, UnitsPreference } from '@woven/core';
import { View } from 'react-native';

import { Chip } from '../atoms/Chip';
import { Text } from '../atoms/Text';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Sistema' },
];

const UNITS_OPTIONS: { value: UnitsPreference; label: string }[] = [
  { value: 'metric', label: 'Métrico' },
  { value: 'imperial', label: 'Imperial' },
];

export type PreferencesSettingsProps = {
  theme: ThemePreference;
  units: UnitsPreference | undefined;
  onThemeChange: (theme: ThemePreference) => void;
  onUnitsChange: (units: UnitsPreference) => void;
};

/** Appearance (light/dark/system) and units choices. */
export function PreferencesSettings({
  theme,
  units,
  onThemeChange,
  onUnitsChange,
}: PreferencesSettingsProps) {
  return (
    <View className="gap-lg">
      <View className="gap-sm">
        <Text variant="label-caps" className="text-on-surface-variant">
          Apariencia
        </Text>
        <View className="flex-row gap-sm">
          {THEME_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              className="flex-1"
              selected={theme === option.value}
              onPress={() => onThemeChange(option.value)}
            />
          ))}
        </View>
      </View>

      <View className="gap-sm">
        <Text variant="label-caps" className="text-on-surface-variant">
          Unidades
        </Text>
        <View className="flex-row gap-sm">
          {UNITS_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              className="flex-1"
              selected={units === option.value}
              onPress={() => onUnitsChange(option.value)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
