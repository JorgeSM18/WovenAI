import { matchLabel } from '@woven/core';
import { useDeleteOutfit, useOutfit } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FlowHeader,
  OutfitCanvas,
  Skeleton,
  Text,
} from '@woven/ui';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ScrollView, View } from 'react-native';

/** Web look detail (/outfit/:id). */
export function OutfitPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const outfit = useOutfit(id);
  const remove = useDeleteOutfit();
  const loadDraft = useStudioDraft((state) => state.load);
  const [confirming, setConfirming] = useState(false);
  const back = () => void navigate('/outfits');
  const data = outfit.data;
  const archived = data?.items.filter((item) => item.isArchived) ?? [];

  return (
    <View className="flex-1">
      <FlowHeader title={data?.name ?? 'Look'} onBack={back} />
      <ScrollView className="flex-1">
        <View className="w-full max-w-md gap-md self-center p-md">
          {outfit.isError ? (
            <ErrorState title="No pudimos cargar este look" onRetry={() => void outfit.refetch()} />
          ) : !data ? (
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          ) : (
            <>
              <View className="overflow-hidden rounded-xl bg-garment-backdrop">
                <OutfitCanvas items={data.items} />
              </View>
              {data.matchScore != null ? (
                <Text variant="body-lg" className="text-on-surface">
                  {matchLabel(data.matchScore)} · {data.matchScore}/100
                </Text>
              ) : null}
              <Text variant="body-md" className="text-on-surface-variant">
                {data.items.map((item) => item.name).join(', ')}
              </Text>
              {archived.length > 0 ? (
                <Text variant="body-md" className="text-on-surface-variant">
                  Ya no están en tu armario: {archived.map((item) => item.name).join(', ')}.
                </Text>
              ) : null}
              <View className="gap-sm">
                <Button
                  label="Editar look"
                  onPress={() => {
                    loadDraft({ items: data.items, name: data.name, outfitId: data.id });
                    void navigate('/studio');
                  }}
                />
                <Button
                  label="Eliminar look"
                  variant="secondary"
                  onPress={() => setConfirming(true)}
                />
              </View>
            </>
          )}
        </View>
      </ScrollView>
      <ConfirmDialog
        visible={confirming}
        title="¿Eliminar este look?"
        message="Tus prendas siguen en el armario. Los días de viaje que lo usaban se quedan sin look."
        confirmLabel="Eliminar"
        destructive
        isBusy={remove.isPending}
        error={remove.isError ? 'No se pudo eliminar. Inténtalo de nuevo.' : null}
        onCancel={() => setConfirming(false)}
        onConfirm={() => remove.mutate(id, { onSuccess: back })}
      />
    </View>
  );
}
