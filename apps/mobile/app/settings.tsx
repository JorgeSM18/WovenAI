import { useProfile, useUpdateProfile } from '@woven/data';
import { FlowHeader, FullScreenFlowTemplate, PreferencesSettings, useTheme } from '@woven/ui';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { useUserId } from '../src/providers/useUserId';

export default function SettingsScreen() {
  const userId = useUserId();
  const profile = useProfile(userId);
  const update = useUpdateProfile(userId);
  const { mode, setMode } = useTheme();

  return (
    <FullScreenFlowTemplate header={<FlowHeader title="Ajustes" onBack={() => router.back()} />}>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="gap-lg px-margin-mobile py-gutter">
          <PreferencesSettings
            theme={profile.data?.theme ?? mode}
            units={profile.data?.units}
            onThemeChange={(theme) => {
              setMode(theme);
              update.mutate({ theme });
            }}
            onUnitsChange={(units) => update.mutate({ units })}
          />
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
