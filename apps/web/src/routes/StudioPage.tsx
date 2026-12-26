import { useStudioActions } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import { Button, FlowHeader, LookBuilder } from '@woven/ui';
import { useNavigate } from 'react-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { PAGE, WIDE_MIN_WIDTH } from '../features/layout';
import { useUserId } from '../features/useUserId';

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
      <FlowHeader
        title={draft.outfitId ? 'Editar look' : 'Crear un look'}
        closes
        onBack={close}
        trailing={
          <Button
            className="mr-xs md:mr-sm"
            label={studio.isSaving ? 'Guardando…' : 'Guardar'}
            disabled={studio.canvas.length === 0 || studio.isSaving}
            onPress={save}
          />
        }
      />
      <ScrollView className="flex-1">
        <View className={PAGE}>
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
