import { useGarmentDraft, useImageUrl } from '@woven/data';
import { usePhotoQueue, type QueuedPhoto } from '@woven/store';
import {
  Button,
  ConfirmDialog,
  DraftStageNotice,
  FlowHeader,
  GarmentForm,
  InsightBanner,
} from '@woven/ui';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { PAGE } from './layout';
import { toDraftPhoto } from './photos';

export type ReviewPhotoProps = {
  photo: QueuedPhoto;
  /** Photos left, this one included. */
  remaining: number;
  /** Something to tell first, e.g. the files that were left out. */
  notice?: string;
  onBack: () => void;
  onSaved: (garmentId: string) => void;
};

/** Turns one photo into a garment. Mount it with the photo's id as `key`. */
export function ReviewPhoto({ photo, remaining, notice, onBack, onSaved }: ReviewPhotoProps) {
  const [draftPhoto] = useState(() => toDraftPhoto(photo));
  const draft = useGarmentDraft(photo.userId, draftPhoto);
  const cutout = useImageUrl(draft.processedImageId);
  const removeFromQueue = usePhotoQueue((state) => state.remove);
  const [discarding, setDiscarding] = useState(false);

  const save = async () => {
    const garmentId = await draft.save();
    if (!garmentId) return;
    removeFromQueue(photo.id);
    onSaved(garmentId);
  };

  return (
    <View className="flex-1">
      <FlowHeader
        title={remaining > 1 ? `Nueva prenda · quedan ${remaining}` : 'Nueva prenda'}
        onBack={() => {
          draft.discard(); // what was uploaded; the photo stays in the queue
          onBack();
        }}
      />
      <ScrollView className="flex-1">
        <View className={`w-full max-w-md gap-sm self-center ${PAGE}`}>
          {notice ? <InsightBanner icon="alert-circle-outline" text={notice} /> : null}
          <GarmentForm
            {...draft.form}
            previewUri={cutout.data ?? photo.uri}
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
          removeFromQueue(photo.id);
        }}
      />
    </View>
  );
}
