import { useGarment, useGarmentEdit, type GarmentDetail } from '@woven/data';
import { ErrorState, FlowHeader, GarmentForm, Skeleton } from '@woven/ui';
import { useNavigate, useParams } from 'react-router';
import { ScrollView, View } from 'react-native';

import { PAGE } from '../features/layout';

function EditForm({ garment, onSaved }: { garment: GarmentDetail; onSaved: () => void }) {
  const edit = useGarmentEdit(garment);
  return (
    <GarmentForm
      {...edit.form}
      previewUri={garment.imageUrl}
      saveLabel="Guardar cambios"
      canSave={edit.canSave}
      isSaving={edit.isSaving}
      saveError={edit.error}
      onSave={() => edit.save(onSaved)}
    />
  );
}

/** Web garment editor (/garment/:id/edit). */
export function GarmentEditPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const garment = useGarment(id);
  const back = () => void navigate(`/garment/${id}`, { replace: true });
  return (
    <View className="flex-1">
      <FlowHeader title="Editar prenda" onBack={back} />
      <ScrollView className="flex-1">
        <View className={`w-full max-w-md self-center ${PAGE}`}>
          {garment.isError ? (
            <ErrorState
              title="No pudimos cargar esta prenda"
              onRetry={() => void garment.refetch()}
            />
          ) : garment.data ? (
            <EditForm key={id} garment={garment.data} onSaved={back} />
          ) : (
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          )}
        </View>
      </ScrollView>
    </View>
  );
}
