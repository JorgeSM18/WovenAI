import {
  useAuth,
  useGarmentDraft,
  useImageUrl,
  useRemoveGarmentBackground,
  useUploadImage,
} from '@woven/data';
import { Button, EmptyStateTemplate, FlowHeader, GarmentForm, Icon, Text } from '@woven/ui';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ScrollView, View } from 'react-native';

import { pickImageForUpload } from '../features/pickImage';

/** Web new garment (/garment/new): pick a photo from the computer, upload it and
 *  fill the shared form (AI suggestion included). */
export function GarmentNewPage() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const navigate = useNavigate();
  const upload = useUploadImage();
  const removeBackground = useRemoveGarmentBackground(userId);

  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [imageId, setImageId] = useState<string | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);

  const draft = useGarmentDraft(userId, imageId);
  const cutoutUrl = useImageUrl(draft.processedImageId);

  // Release the local preview's object URL when it's replaced or on leave.
  useEffect(
    () => () => {
      if (previewUri) URL.revokeObjectURL(previewUri);
    },
    [previewUri],
  );

  const back = () => {
    void navigate('/inventory');
  };

  const choosePhoto = async () => {
    setPickError(null);
    try {
      const image = await pickImageForUpload();
      if (!image) return;
      setPreviewUri(URL.createObjectURL(new Blob([image.bytes], { type: image.mime })));
      const uploaded = await upload.mutateAsync({ userId, type: 'original', ...image });
      setImageId(uploaded.id);
    } catch (err) {
      console.error('[garment-new] photo upload failed', err);
      setPreviewUri(null);
      setPickError(
        `No se pudo subir la foto: ${err instanceof Error ? err.message : 'error desconocido'}`,
      );
    }
  };

  const save = async () => {
    const garmentId = await draft.save();
    if (!garmentId) return;
    // Every garment ends up as a cutout (the photo stays if rembg is unavailable).
    if (imageId && !draft.processedImageId) {
      removeBackground.mutate({ garmentId, imageId });
    }
    void navigate(`/garment/${garmentId}`, { replace: true });
  };

  return (
    <View className="flex-1">
      <FlowHeader title="Nueva prenda" onBack={back} />
      <ScrollView className="flex-1">
        <View className="w-full max-w-md self-center p-md">
          {!previewUri ? (
            <EmptyStateTemplate
              icon={<Icon name="tshirt-crew-outline" size={48} className="text-outline" />}
              title="Añade una prenda"
              description="Elige una foto de la prenda (JPG, PNG o WebP). Se optimiza y se le quitan los metadatos antes de subirla."
              action={
                <View className="items-center gap-sm">
                  <Button
                    label="Elegir foto"
                    onPress={() => {
                      void choosePhoto();
                    }}
                  />
                  {pickError ? (
                    <Text
                      variant="body-md"
                      className="text-center text-error"
                      accessibilityLiveRegion="polite"
                    >
                      {pickError}
                    </Text>
                  ) : null}
                </View>
              }
            />
          ) : (
            <GarmentForm
              previewUri={cutoutUrl.data ?? previewUri}
              categories={draft.categories}
              colors={draft.colors}
              name={draft.name}
              onNameChange={draft.setName}
              categoryId={draft.categoryId}
              onCategoryChange={draft.setCategoryId}
              colorId={draft.colorId}
              onColorChange={draft.setColorId}
              season={draft.season}
              onSeasonChange={draft.setSeason}
              onSuggest={
                imageId
                  ? () => {
                      void draft.suggest();
                    }
                  : undefined
              }
              isSuggesting={draft.isSuggesting}
              suggestError={draft.suggestError}
              notice={
                upload.isPending ? (
                  <Text variant="body-md" className="text-on-surface-variant">
                    Subiendo la foto…
                  </Text>
                ) : null
              }
              canSave={draft.canSave && imageId !== null}
              isSaving={draft.isSaving}
              saveError={draft.saveError}
              onSave={() => {
                void save();
              }}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}
