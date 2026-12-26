import { useProfile, useUpdateProfile } from '@woven/data';
import { ErrorState, FlowHeader, FullScreenFlowTemplate, ProfileEditForm } from '@woven/ui';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { authService } from '../src/auth/client';
import { useUserId } from '../src/providers/useUserId';

export default function EditProfileScreen() {
  const userId = useUserId();
  const profile = useProfile(userId);
  const update = useUpdateProfile(userId);

  return (
    <FullScreenFlowTemplate
      header={<FlowHeader title="Editar perfil" onBack={() => router.back()} />}
    >
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-margin-mobile py-gutter">
          {profile.isError ? (
            <ErrorState
              title="No pudimos cargar tu perfil"
              onRetry={() => void profile.refetch()}
            />
          ) : profile.data ? (
            <ProfileEditForm
              initialUsername={profile.data.displayName}
              initialCity={profile.data.homeCity}
              onSave={async ({ username, homeCity, password }) => {
                await update.mutateAsync({ displayName: username, homeCity });
                if (password) await authService.updatePassword(password.next, password.current);
                router.back();
              }}
            />
          ) : null}
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
