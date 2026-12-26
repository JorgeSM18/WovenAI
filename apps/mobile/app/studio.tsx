import { useStudioActions } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import { Button, FlowHeader, FullScreenFlowTemplate, LookBuilder } from '@woven/ui';
import { router } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { useUserId } from '../src/providers/useUserId';

const WIDE_MIN_WIDTH = 768;

/**
 * Studio (E06): compose or edit a look on the canvas, reviewed live, then name and save
 * it. The draft store keeps the look in progress if the user leaves and comes back.
 */
export default function StudioScreen() {
  const draft = useStudioDraft();
  const studio = useStudioActions(useUserId(), draft.items, draft.outfitId);
  const wide = useWindowDimensions().width >= WIDE_MIN_WIDTH;

  const save = () => {
    const isEdit = draft.outfitId !== null;
    studio.saveOutfit(draft.name, (id) => {
      draft.reset();
      if (isEdit) router.back();
      else router.replace(`/outfit/${id}`);
    });
  };

  const header = (
    <FlowHeader
      title={draft.outfitId ? 'Editar look' : 'Crear un look'}
      closes
      onBack={() => router.back()}
      trailing={
        <Button
          className="mr-xs md:mr-sm"
          label={studio.isSaving ? 'Guardando…' : 'Guardar'}
          disabled={studio.canvas.length === 0 || studio.isSaving}
          onPress={save}
        />
      }
    />
  );

  return (
    <FullScreenFlowTemplate header={header}>
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="px-margin-mobile py-gutter">
          <LookBuilder
            garments={studio.garments.data ?? []}
            items={studio.canvas}
            onAdd={draft.addItem}
            onRemove={draft.removeItem}
            onChange={draft.updateItem}
            onBringToFront={draft.bringToFront}
            onSendToBack={draft.sendToBack}
            onUndo={draft.undo}
            onRedo={draft.redo}
            canUndo={draft.past.length > 0}
            canRedo={draft.future.length > 0}
            review={studio.review}
            name={draft.name}
            onNameChange={draft.setName}
            saveError={studio.saveError}
            wide={wide}
          />
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
