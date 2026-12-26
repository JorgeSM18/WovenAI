import { useDeleteAccount } from '@woven/data';
import { usePhotoQueue } from '@woven/store';
import { DeleteAccountPanel, FlowHeader, FullScreenFlowTemplate } from '@woven/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { authService } from '../src/auth/client';
import { useUserId } from '../src/providers/useUserId';

export default function DeleteAccountScreen() {
  const userId = useUserId();
  const remove = useDeleteAccount();
  const [error, setError] = useState<string | null>(null);

  const onDelete = () => {
    setError(null);
    remove.mutate(undefined, {
      onSuccess: async () => {
        // Their photos still on this phone go too.
        usePhotoQueue.setState(({ items }) => ({
          items: items.filter((photo) => photo.userId !== userId),
        }));
        // The session is invalid now; clear it locally, but navigate regardless.
        try {
          await authService.signOut();
        } catch {
          // ignore — the account is already gone
        }
        router.replace('/login');
      },
      onError: () => setError('No se pudo eliminar la cuenta. Inténtalo de nuevo.'),
    });
  };

  return (
    <FullScreenFlowTemplate
      header={<FlowHeader title="Eliminar cuenta" onBack={() => router.back()} />}
    >
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-margin-mobile py-gutter">
          <DeleteAccountPanel
            isDeleting={remove.isPending}
            error={error}
            onDelete={onDelete}
            onCancel={() => router.back()}
          />
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
