import { useProfile, useUpdateProfile } from '@woven/data';
import { FlowHeader, FullScreenFlowTemplate, ProfileEditForm } from '@woven/ui';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { authService } from '../src/auth/client';
import { useAuth } from '../src/providers/AuthProvider';

export default function EditProfileScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const profile = useProfile(userId);
  const update = useUpdateProfile(userId);

  return (
    <FullScreenFlowTemplate
      header={<FlowHeader title="Editar perfil" onBack={() => router.back()} />}
    >
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="p-md">
          <ProfileEditForm
            initialUsername={profile.data?.displayName}
            onSave={async (username, password) => {
              if (username !== profile.data?.displayName) {
                await update.mutateAsync({ displayName: username });
              }
              if (password) await authService.updatePassword(password);
              router.back();
            }}
          />
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
