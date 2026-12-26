import { useSaveTrip, useTrip } from '@woven/data';
import { FlowHeader, TripForm } from '@woven/ui';
import { useNavigate, useParams } from 'react-router';
import { ScrollView, View } from 'react-native';

import { PAGE } from '../features/layout';
import { useUserId } from '../features/useUserId';

/** Web trip form: a new trip (/trips/new) or an existing one (/trip/:id/edit). */
export function TripFormPage() {
  const { id = null } = useParams();
  const navigate = useNavigate();
  const save = useSaveTrip(useUserId());
  const trip = useTrip(id ?? '');
  return (
    <View className="flex-1">
      <FlowHeader
        title={id ? 'Editar viaje' : 'Nuevo viaje'}
        onBack={() => void navigate(id ? `/trip/${id}` : '/trips')}
      />
      <ScrollView className="flex-1">
        <View className={`w-full max-w-md self-center ${PAGE}`}>
          {!id || trip.data ? (
            <TripForm
              initial={trip.data}
              submitLabel={id ? 'Guardar cambios' : 'Crear viaje'}
              isSaving={save.isPending}
              error={save.isError ? 'No se pudo guardar el viaje. Inténtalo de nuevo.' : null}
              onSubmit={(draft) =>
                save.mutate(
                  { id, draft },
                  { onSuccess: (saved) => void navigate(`/trip/${saved}`, { replace: true }) },
                )
              }
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
