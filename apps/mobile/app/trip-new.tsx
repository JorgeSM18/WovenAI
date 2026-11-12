import { useCreateTrip } from '@woven/data';
import { FlowHeader, FullScreenFlowTemplate, TripForm } from '@woven/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useAuth } from '../src/providers/AuthProvider';

export default function NewTripScreen() {
  const { session } = useAuth();
  const create = useCreateTrip(session?.user.id ?? '');
  const [error, setError] = useState<string | null>(null);

  return (
    <FullScreenFlowTemplate
      header={<FlowHeader title="Nuevo viaje" onBack={() => router.back()} />}
    >
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="p-md">
          <TripForm
            isSaving={create.isPending}
            error={error}
            onSubmit={(draft) => {
              setError(null);
              create.mutate(draft, {
                onSuccess: () => router.back(),
                onError: () => setError('No se pudo crear el viaje. Inténtalo de nuevo.'),
              });
            }}
          />
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
