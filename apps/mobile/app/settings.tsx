import { useProfile, useUpdateProfile } from '@woven/data';
import {
  FlowHeader,
  FullScreenFlowTemplate,
  PreferencesSettings,
  SettingRow,
  Text,
  useTheme,
} from '@woven/ui';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { useAuth } from '../src/providers/AuthProvider';

export default function SettingsScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const profile = useProfile(userId);
  const update = useUpdateProfile(userId);
  const { mode, setMode } = useTheme();

  return (
    <FullScreenFlowTemplate header={<FlowHeader title="Ajustes" onBack={() => router.back()} />}>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="gap-lg p-md">
          <PreferencesSettings
            theme={profile.data?.theme ?? mode}
            units={profile.data?.units}
            onThemeChange={(theme) => {
              setMode(theme);
              update.mutate({ theme });
            }}
            onUnitsChange={(units) => update.mutate({ units })}
          />

          <View>
            <Text variant="label-caps" className="text-on-surface-variant">
              Más
            </Text>
            {/* Remaining settings are Pending Definition in the PRD. */}
            <SettingRow title="Notificaciones" subtitle="Próximamente" />
            <SettingRow title="Privacidad y datos" subtitle="Próximamente" />
          </View>
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
