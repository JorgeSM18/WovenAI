import { useGarmentDraft, useImageUrl } from '@woven/data';
import { usePhotoQueue, type QueuedPhoto } from '@woven/store';
import {
  Button,
  ConfirmDialog,
  DraftStageNotice,
  FlowHeader,
  FullScreenFlowTemplate,
  GarmentForm,
} from '@woven/ui';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { photoUri, toDraftPhoto } from '../src/features/capture/photoFiles';
import { useUserId } from '../src/providers/useUserId';

/** Turns one photo into a garment. Mounted with the photo's id as `key`. */
function ReviewPhoto({ photo, remaining }: { photo: QueuedPhoto; remaining: number }) {
  const [draftPhoto] = useState(() => toDraftPhoto(photo));
  const draft = useGarmentDraft(photo.userId, draftPhoto);
  const cutout = useImageUrl(draft.processedImageId);
  const removeFromQueue = usePhotoQueue((state) => state.remove);
  const [discarding, setDiscarding] = useState(false);

  const save = async () => {
    const garmentId = await draft.save();
    if (!garmentId) return;
    if (remaining === 1) router.replace(`/garment/${garmentId}`);
    removeFromQueue(photo.id);
  };

  return (
    <FullScreenFlowTemplate
      header={
        <FlowHeader
          title={remaining > 1 ? `Nueva prenda · quedan ${remaining}` : 'Nueva prenda'}
          onBack={() => {
            draft.discard(); // what was uploaded; the photo stays in the queue
            router.back();
          }}
        />
      }
    >
      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="gap-sm px-margin-mobile py-gutter">
          <GarmentForm
            {...draft.form}
            previewUri={cutout.data ?? photoUri(photo.uri)}
            notice={<DraftStageNotice stage={draft.stage} onRetry={draft.retry} />}
            canSave={draft.canSave}
            isSaving={draft.isSaving}
            saveError={draft.saveError}
            onSave={() => void save()}
          />
          <Button
            label="Descartar esta foto"
            variant="ghost-danger"
            disabled={draft.isSaving}
            onPress={() => setDiscarding(true)}
          />
        </View>
      </ScrollView>
      <ConfirmDialog
        visible={discarding}
        title="¿Descartar esta foto?"
        message="No se creará ninguna prenda con ella."
        confirmLabel="Descartar"
        destructive
        onCancel={() => setDiscarding(false)}
        onConfirm={() => {
          draft.discard();
          if (remaining === 1) router.back();
          removeFromQueue(photo.id);
        }}
      />
    </FullScreenFlowTemplate>
  );
}

/** Reviews the photos on the device one by one (T-0406/T-0407/T-0409). */
export default function GarmentReviewScreen() {
  const userId = useUserId();
  const items = usePhotoQueue((state) => state.items);
  const pending = items.filter((photo) => photo.userId === userId);
  const [first] = useState(pending.length);
  const current = pending[0];
  if (current) {
    return <ReviewPhoto key={current.id} photo={current} remaining={pending.length} />;
  }
  // Opened with nothing to review (e.g. a deep link); after the last one we're leaving.
  return first === 0 ? <Redirect href="/capture" /> : null;
}
