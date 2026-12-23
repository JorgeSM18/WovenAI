import { useStudioActions } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import { Button, Icon, IconButton, LookBuilder, Text } from '@woven/ui';
import { useNavigate } from 'react-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { useUserId } from '../features/useUserId';

// Look beside the wardrobe from this width (same breakpoint as the nav).
const WIDE_MIN_WIDTH = 768;

/** Web Studio (/studio): compose or edit a look on the canvas and save it. */
export function StudioPage() {
  const userId = useUserId();
  const navigate = useNavigate();
  const draft = useStudioDraft();
  const studio = useStudioActions(userId, draft.items, draft.outfitId);
  const wide = useWindowDimensions().width >= WIDE_MIN_WIDTH;
  const close = () => void navigate(draft.outfitId ? `/outfit/${draft.outfitId}` : '/outfits');

  const save = () =>
    studio.saveOutfit(draft.name, (id) => {
      draft.reset();
      void navigate(`/outfit/${id}`, { replace: true });
    });

  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-sm border-b border-outline-variant bg-surface px-md py-sm">
        <IconButton icon={<Icon name="close" />} accessibilityLabel="Cerrar" onPress={close} />
        <Text
          variant="title-sm"
          className="flex-1 text-on-surface"
          accessibilityRole="header"
          aria-level={1}
        >
          {draft.outfitId ? 'Editar look' : 'Crear un look'}
        </Text>
        <Button
          label={studio.isSaving ? 'Guardando…' : 'Guardar look'}
          disabled={studio.canvas.length === 0 || studio.isSaving}
          onPress={save}
        />
      </View>
      <ScrollView className="flex-1">
        <View className="p-md">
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
    </View>
  );
}
