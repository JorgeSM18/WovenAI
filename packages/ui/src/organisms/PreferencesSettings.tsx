import type { ThemePreference, UnitsPreference } from '@woven/core';
import { Linking, Pressable, View } from 'react-native';

import { Text } from '../atoms/Text';
import { ViewModeToggle } from '../molecules/ViewModeToggle';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Sistema' },
];

const UNITS_OPTIONS: { value: UnitsPreference; label: string }[] = [
  { value: 'metric', label: 'Celsius' },
  { value: 'imperial', label: 'Fahrenheit' },
];

export type PreferencesSettingsProps = {
  theme: ThemePreference;
  units: UnitsPreference | undefined;
  onThemeChange: (theme: ThemePreference) => void;
  onUnitsChange: (units: UnitsPreference) => void;
};

/** Appearance (light/dark/system) and temperature units. */
export function PreferencesSettings({
  theme,
  units,
  onThemeChange,
  onUnitsChange,
}: PreferencesSettingsProps) {
  return (
    <View className="gap-gutter">
      <View className="gap-sm">
        <Text variant="label-sm" className="text-on-surface-variant">
          Apariencia
        </Text>
        <ViewModeToggle
          options={THEME_OPTIONS}
          value={theme}
          onChange={(value) => {
            const option = THEME_OPTIONS.find((candidate) => candidate.value === value);
            if (option) onThemeChange(option.value);
          }}
        />
      </View>

      <View className="gap-sm">
        <Text variant="label-sm" className="text-on-surface-variant">
          Temperatura
        </Text>
        <ViewModeToggle
          options={UNITS_OPTIONS}
          value={units ?? ''}
          onChange={(value) => {
            const option = UNITS_OPTIONS.find((candidate) => candidate.value === value);
            if (option) onUnitsChange(option.value);
          }}
        />
        {/* Attribution required by the data's licence (CC BY 4.0). */}
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL('https://open-meteo.com/')}
          className="min-h-touch-target-min justify-center self-start"
        >
          <Text variant="label-sm" className="text-on-surface-variant underline">
            Datos del tiempo: Open-Meteo.com (CC BY 4.0)
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
