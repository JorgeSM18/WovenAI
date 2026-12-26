import { useSaveTrip, useTrip } from '@woven/data';
import { FlowHeader, FullScreenFlowTemplate, TripForm } from '@woven/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { useUserId } from '../src/providers/useUserId';

/** Creates a trip or, with `id`, edits it. */
export default function TripFormScreen() {
  const { id = null } = useLocalSearchParams<{ id?: string }>();
  const save = useSaveTrip(useUserId());
  const trip = useTrip(id ?? '');
  return (
    <FullScreenFlowTemplate
      header={
        <FlowHeader title={id ? 'Editar viaje' : 'Nuevo viaje'} onBack={() => router.back()} />
      }
    >
      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="px-margin-mobile py-gutter">
          {!id || trip.data ? (
            <TripForm
              initial={trip.data}
              submitLabel={id ? 'Guardar cambios' : 'Crear viaje'}
              isSaving={save.isPending}
              error={save.isError ? 'No se pudo guardar el viaje. Inténtalo de nuevo.' : null}
              onSubmit={(draft) =>
                save.mutate(
                  { id, draft },
                  {
                    onSuccess: (saved) => (id ? router.back() : router.replace(`/trip/${saved}`)),
                  },
                )
              }
            />
          ) : null}
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
