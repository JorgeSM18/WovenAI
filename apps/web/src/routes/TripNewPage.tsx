import { useAuth, useCreateTrip } from '@woven/data';
import { FlowHeader, TripForm } from '@woven/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ScrollView, View } from 'react-native';

/** Web new trip (/trips/new): destination + dates, then open the trip. */
export function TripNewPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const create = useCreateTrip(session?.user.id ?? '');
  const [error, setError] = useState<string | null>(null);

  return (
    <View className="flex-1">
      <FlowHeader
        title="Nuevo viaje"
        onBack={() => {
          void navigate('/trips');
        }}
      />
      <ScrollView className="flex-1">
        <View className="w-full max-w-md self-center p-md">
          <TripForm
            isSaving={create.isPending}
            error={error}
            onSubmit={(draft) => {
              setError(null);
              create.mutate(draft, {
                onSuccess: () => {
                  void navigate('/trips', { replace: true });
                },
                onError: () => setError('No se pudo crear el viaje. Inténtalo de nuevo.'),
              });
            }}
          />
        </View>
      </ScrollView>
    </View>
  );
}
