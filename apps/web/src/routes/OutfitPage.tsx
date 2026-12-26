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

import { PAGE } from '../features/layout';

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
      <FlowHeader onBack={back} />
      <ScrollView className="flex-1">
        <View className={`w-full gap-md ${PAGE}`}>
          {outfit.isError ? (
            <ErrorState title="No pudimos cargar este look" onRetry={() => void outfit.refetch()} />
          ) : !data ? (
            <Skeleton className="aspect-[3/4] w-full md:w-1/2" />
          ) : (
            <View className="gap-gutter md:flex-row md:items-start md:gap-lg">
              <View className="overflow-hidden rounded-lg bg-garment-backdrop md:w-1/2">
                <OutfitCanvas items={data.items} />
              </View>
              <View className="gap-gutter md:flex-1">
                <View className="gap-base">
                  <Text
                    variant="headline-lg-mobile"
                    className="text-on-surface"
                    accessibilityRole="header"
                  >
                    {data.name}
                  </Text>
                  {data.matchScore != null ? (
                    <Text variant="body-md" className="text-on-surface-variant">
                      {matchLabel(data.matchScore)} · {data.matchScore}/100
                    </Text>
                  ) : null}
                </View>
                <View className="border-b border-outline-variant">
                  {data.items.map((item) => (
                    <Text
                      key={item.garmentId}
                      variant="body-md"
                      className="border-t border-outline-variant py-xs text-on-surface"
                    >
                      {item.name}
                    </Text>
                  ))}
                </View>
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
                    variant="ghost-danger"
                    onPress={() => setConfirming(true)}
                  />
                </View>
              </View>
            </View>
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
