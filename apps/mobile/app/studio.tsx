import { useGarments, useStudioActions } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import { Button, FullScreenFlowTemplate, Icon, IconButton, LookBuilder, Text } from '@woven/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useAuth } from '../src/providers/AuthProvider';

/**
 * Studio (E06): build a look by picking garments while the AI rates the
 * combination live (score, opinion, tips); then name and save it. The draft
 * store keeps the picks if the user leaves and comes back. Saved looks are laid
 * out automatically (autoLayoutOutfit).
 */
export default function StudioScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const garments = useGarments(userId);

  const items = useStudioDraft((state) => state.items);
  const addItem = useStudioDraft((state) => state.addItem);
  const removeItem = useStudioDraft((state) => state.removeItem);
  const reset = useStudioDraft((state) => state.reset);
  const selectedIds = items.map((item) => item.garmentId);
  const studio = useStudioActions(userId, selectedIds);
  const [name, setName] = useState('');

  const toggle = (garmentId: string) => {
    if (selectedIds.includes(garmentId)) {
      removeItem(garmentId);
      return;
    }
    const garment = garments.data?.find((g) => g.id === garmentId);
    if (garment) addItem({ garmentId, thumbnailUrl: garment.thumbnailUrl });
  };

  const save = () =>
    studio.saveOutfit(name, () => {
      reset();
      setName('');
      router.back();
    });

  const header = (
    <View className="flex-row items-center gap-sm border-b border-outline-variant bg-surface px-md py-sm">
      <IconButton
        icon={<Icon name="close" />}
        accessibilityLabel="Cerrar"
        onPress={() => router.back()}
      />
      <Text variant="title-sm" className="flex-1 text-on-surface">
        Crear un look
      </Text>
      <Button
        label={studio.isSaving ? 'Guardando…' : 'Guardar'}
        disabled={selectedIds.length === 0 || studio.isSaving}
        onPress={save}
      />
    </View>
  );

  return (
    <FullScreenFlowTemplate header={header}>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="p-md">
          <LookBuilder
            garments={garments.data ?? []}
            selectedIds={selectedIds}
            onToggle={toggle}
            match={studio.match}
            name={name}
            onNameChange={setName}
            saveError={studio.saveError}
          />
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
