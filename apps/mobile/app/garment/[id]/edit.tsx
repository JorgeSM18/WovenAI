import { useGarment, useGarmentEdit, type GarmentDetail } from '@woven/data';
import { ErrorState, FlowHeader, FullScreenFlowTemplate, GarmentForm, Skeleton } from '@woven/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

function EditForm({ garment }: { garment: GarmentDetail }) {
  const edit = useGarmentEdit(garment);
  return (
    <GarmentForm
      {...edit.form}
      previewUri={garment.imageUrl}
      saveLabel="Guardar cambios"
      canSave={edit.canSave}
      isSaving={edit.isSaving}
      saveError={edit.error}
      onSave={() => edit.save(() => router.back())}
    />
  );
}

export default function GarmentEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const garment = useGarment(id ?? '');
  return (
    <FullScreenFlowTemplate
      header={<FlowHeader title="Editar prenda" onBack={() => router.back()} />}
    >
      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="px-margin-mobile py-gutter">
          {garment.isError ? (
            <ErrorState
              title="No pudimos cargar esta prenda"
              onRetry={() => void garment.refetch()}
            />
          ) : garment.data ? (
            <EditForm key={id} garment={garment.data} />
          ) : (
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          )}
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
