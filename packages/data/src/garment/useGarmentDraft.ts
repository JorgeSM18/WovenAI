import type { Season } from '@woven/core';
import { useState } from 'react';

import { useClassifyGarment, useRemoveBackground } from '../ai/useAi';
import { deleteImageAssets } from '../image/imageAssetRepository';
import { useCategories, useColors } from '../reference/useReference';
import { useSupabaseClient } from '../supabaseContext';
import { applyClassification } from './garmentSuggestion';
import { useCreateGarment } from './useCreateGarment';

/**
 * State and actions of the "new garment" form, shared by mobile and web:
 * fields, "Sugerir con IA" and save. "Suggest" removes the background first
 * (self-hosted) and classifies the *processed* image, so the original photo of
 * a person never reaches an external AI (ADR-016). Platform concerns (queues,
 * navigation) stay in the app around `save`.
 */
export function useGarmentDraft(userId: string, imageId: string | null) {
  const client = useSupabaseClient();
  const categories = useCategories();
  const colors = useColors();
  const create = useCreateGarment(userId);
  const classify = useClassifyGarment();
  const removeBg = useRemoveBackground();

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [colorId, setColorId] = useState<string | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [processedImageId, setProcessedImageId] = useState<string | null>(null);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const canSave = name.trim().length > 0 && categoryId !== null && colorId !== null;

  const reset = () => {
    setName('');
    setCategoryId(null);
    setColorId(null);
    setSeason(null);
    setProcessedImageId(null);
    setSuggestError(null);
    setSaveError(null);
    create.reset();
  };

  /** Abandons the draft: deletes its uploaded photo and cutout (plus any other
   *  unsaved uploads passed in) so they don't stay orphaned in Storage. Best
   *  effort, and a no-op once the garment is being or has been saved. */
  const discard = (otherImageIds: string[] = []) => {
    if (create.isPending || create.isSuccess) return;
    const ids = [imageId, processedImageId, ...otherImageIds].filter(
      (id): id is string => id !== null,
    );
    void deleteImageAssets(client, ids).catch((err: unknown) => {
      console.error('[garment] discard failed', err);
    });
  };

  const suggest = async () => {
    if (!imageId) return;
    setSuggestError(null);
    try {
      // Reuse the cutout if a previous suggestion already produced one.
      const processedId = processedImageId ?? (await removeBg.mutateAsync(imageId));
      setProcessedImageId(processedId);
      const suggestion = applyClassification(
        await classify.mutateAsync(processedId),
        categories.data ?? [],
        colors.data ?? [],
      );
      if (!suggestion) {
        setSuggestError('La IA no reconoció la prenda. Rellena los campos a mano.');
        return;
      }
      if (suggestion.categoryId) setCategoryId(suggestion.categoryId);
      if (suggestion.colorId) setColorId(suggestion.colorId);
      if (suggestion.season) setSeason(suggestion.season);
      if (suggestion.name && name.trim().length === 0) setName(suggestion.name);
    } catch (err) {
      // AI unavailable — the manual form still works, but tell the user.
      console.error('[garment] suggest failed', err);
      const bgFailed = err instanceof Error && err.message.startsWith('remove-background');
      setSuggestError(
        bgFailed
          ? 'No se pudo quitar el fondo de la foto ahora. Rellena los campos a mano.'
          : 'No se pudo analizar la foto ahora. Rellena los campos a mano.',
      );
    }
  };

  /** Creates the garment; resolves its id, or null if it couldn't be saved. */
  const save = async (): Promise<string | null> => {
    if (!canSave || !userId || !categoryId || !colorId) return null;
    setSaveError(null);
    try {
      return await create.mutateAsync({
        userId,
        name: name.trim(),
        categoryId,
        primaryColorId: colorId,
        season,
        originalImageId: imageId,
        processedImageId,
      });
    } catch {
      setSaveError('No se pudo guardar la prenda. Inténtalo de nuevo.');
      return null;
    }
  };

  return {
    categories: categories.data ?? [],
    colors: colors.data ?? [],
    name,
    setName,
    categoryId,
    setCategoryId,
    colorId,
    setColorId,
    season,
    setSeason,
    processedImageId,
    canSave,
    suggest,
    isSuggesting: removeBg.isPending || classify.isPending,
    suggestError,
    save,
    isSaving: create.isPending,
    saveError,
    reset,
    discard,
  };
}
