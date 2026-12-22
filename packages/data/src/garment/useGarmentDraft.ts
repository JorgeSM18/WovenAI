import { classifyGarment, removeBackground } from '@woven/api';
import type { Season } from '@woven/core';
import { useEffect, useRef, useState } from 'react';

import { deleteImageAssets } from '../image/imageAssetRepository';
import { uploadImage, type UploadImageInput } from '../image/uploadImage';
import { useCategories, useColors, useFabrics } from '../reference/useReference';
import { useSupabaseClient } from '../supabaseContext';
import type { GarmentDetail, GarmentFields } from './garmentRepository';
import { applyClassification, type GarmentSuggestion } from './garmentSuggestion';
import { useCreateGarment, useUpdateGarment } from './useCreateGarment';

type FormValues = Omit<GarmentFields, 'categoryId' | 'primaryColorId'> & {
  categoryId: string | null;
  colorId: string | null;
};

const EMPTY: FormValues = {
  name: '',
  categoryId: null,
  colorId: null,
  season: null,
  pattern: null,
  styles: [],
  fabricIds: [],
};

/** Fills only what the user has not touched or filled in: a suggestion never
 *  overwrites their input. */
export function mergeSuggestion(
  values: FormValues,
  suggestion: GarmentSuggestion,
  touched: ReadonlySet<keyof FormValues>,
): FormValues {
  const keep = <K extends keyof FormValues>(key: K, suggested: FormValues[K] | null) => {
    const isEmpty = Array.isArray(suggested) ? suggested.length === 0 : !suggested;
    return touched.has(key) || suggested === null || isEmpty ? values[key] : suggested;
  };
  return {
    name: keep('name', suggestion.name),
    categoryId: keep('categoryId', suggestion.categoryId),
    colorId: keep('colorId', suggestion.colorId),
    season: keep('season', suggestion.season),
    pattern: keep('pattern', suggestion.pattern),
    styles: keep('styles', suggestion.styles),
    fabricIds: keep('fabricIds', suggestion.fabricIds),
  };
}

const toFields = (values: FormValues): GarmentFields | null => {
  const { categoryId, colorId, ...rest } = values;
  if (values.name.trim().length === 0 || !categoryId || !colorId) return null;
  return { ...rest, name: values.name.trim(), categoryId, primaryColorId: colorId };
};

/** Form state and reference options shared by "new garment" and "edit garment". */
function useGarmentFormState(initial: FormValues) {
  const categories = useCategories();
  const colors = useColors();
  const fabrics = useFabrics();
  const [values, setValues] = useState(initial);
  const touched = useRef(new Set<keyof FormValues>());
  const set =
    <K extends keyof FormValues>(key: K) =>
    (value: FormValues[K]) => {
      touched.current.add(key);
      setValues((current) => ({ ...current, [key]: value }));
    };
  return {
    values,
    setValues,
    touched,
    fields: toFields(values),
    reference: {
      categories: categories.data ?? [],
      colors: colors.data ?? [],
      fabrics: fabrics.data ?? [],
    },
    /** Props of the presentational GarmentForm (@woven/ui). */
    form: {
      ...values,
      categories: categories.data ?? [],
      colors: colors.data ?? [],
      fabrics: fabrics.data ?? [],
      onChangeName: set('name'),
      onChangeCategory: set('categoryId'),
      onChangeColor: set('colorId'),
      onChangeSeason: (season: Season | null) => set('season')(season),
      onChangePattern: set('pattern'),
      onChangeStyles: set('styles'),
      onChangeFabrics: set('fabricIds'),
    },
  };
}

/** A photo ready to upload, still on the device. */
export type DraftPhoto = Pick<UploadImageInput, 'mime' | 'width' | 'height'> & {
  readBytes: () => Promise<ArrayBuffer>;
};

/** What the form says about the photo while the user fills it in. */
export type DraftStage = 'uploading' | 'upload_failed' | 'analysing' | 'ready' | 'analysis_failed';

/**
 * State and actions of the "new garment" form, shared by mobile and web: uploads the
 * photo, analyses it (own service, ADR-016) and saves the garment. The photo is
 * analysed as it is, which is quick, and then its cutout, which adds the color. The
 * user can type and save at any point: a cutout that isn't ready yet is finished in
 * the background. One draft per photo: mount it with the photo's id as `key`.
 */
export function useGarmentDraft(userId: string, photo: DraftPhoto) {
  const client = useSupabaseClient();
  const create = useCreateGarment();
  const { setValues, touched, fields, reference, form } = useGarmentFormState(EMPTY);
  const [imageId, setImageId] = useState<string | null>(null);
  const [processedImageId, setProcessedImageId] = useState<string | null>(null);
  const [stage, setStage] = useState<DraftStage>('uploading');
  const [saveError, setSaveError] = useState<string | null>(null);

  const upload = useRef<Promise<string> | null>(null);
  const ended = useRef<'saved' | 'discarded' | null>(null);
  const latestReference = useRef(reference);
  useEffect(() => {
    latestReference.current = reference;
  });

  /** Uploads the photo once; a failed upload can be tried again. */
  const uploadOnce = (): Promise<string> => {
    upload.current ??= photo
      .readBytes()
      .then((bytes) =>
        uploadImage(client, {
          userId,
          bytes,
          type: 'original',
          mime: photo.mime,
          width: photo.width,
          height: photo.height,
        }),
      )
      .then(({ id }) => id)
      .catch((err: unknown) => {
        upload.current = null;
        throw err;
      });
    return upload.current;
  };

  const suggestFrom = async (assetId: string) => {
    const suggestion = applyClassification(
      await classifyGarment(client, assetId),
      latestReference.current,
    );
    if (suggestion) setValues((now) => mergeSuggestion(now, suggestion, touched.current));
  };

  const run = async () => {
    setStage('uploading');
    let id: string;
    try {
      id = await uploadOnce();
    } catch (err) {
      console.error('[garment] upload failed', err);
      setStage('upload_failed');
      return;
    }
    if (ended.current) return;
    setImageId(id);
    setStage('analysing');
    try {
      await suggestFrom(id).catch(() => undefined); // the cutout may still work
      const processedId = await removeBackground(client, id);
      // Abandoned meanwhile: nobody else will remove a cutout that arrives late.
      if (ended.current === 'discarded') await deleteImageAssets(client, [processedId]);
      if (ended.current) return;
      setProcessedImageId(processedId);
      await suggestFrom(processedId);
      setStage('ready');
    } catch (err) {
      // AI unavailable: the manual form still works, and so does saving.
      console.error('[garment] analysis failed', err);
      setStage('analysis_failed');
    }
  };

  const started = useRef(false);
  const runRef = useRef(run);
  const referenceReady = reference.categories.length > 0 && reference.colors.length > 0;
  useEffect(() => {
    if (!referenceReady || started.current) return;
    started.current = true;
    void runRef.current();
  }, [referenceReady]);

  return {
    form,
    stage,
    processedImageId,
    canSave: fields !== null,
    retry: () => void run(),
    /** Creates the garment; resolves its id, or null if it couldn't be saved. */
    save: async (): Promise<string | null> => {
      if (!fields || !userId) return null;
      setSaveError(null);
      try {
        const originalImageId = imageId ?? (await uploadOnce());
        const id = await create.mutateAsync({
          ...fields,
          userId,
          originalImageId,
          processedImageId,
        });
        ended.current = 'saved';
        return id;
      } catch (err) {
        console.error('[garment] save failed', err);
        setSaveError('No se pudo guardar la prenda. Comprueba la conexión e inténtalo de nuevo.');
        return null;
      }
    },
    isSaving: create.isPending,
    saveError,
    /** Abandons the draft: removes its uploaded photo and cutout, so they don't stay
     *  orphaned. Best effort (see `useOrphanCleanup`). */
    discard: () => {
      if (ended.current || create.isPending) return;
      ended.current = 'discarded';
      const ids = [imageId, processedImageId].filter((id): id is string => id !== null);
      const uploading = ids.length === 0 ? upload.current?.then((id) => [id]) : null;
      void Promise.resolve(uploading ?? ids)
        .then((unused) => deleteImageAssets(client, unused))
        .catch((err: unknown) => console.error('[garment] discard failed', err));
    },
  };
}

/** State and save action of the "edit garment" form. */
export function useGarmentEdit(garment: GarmentDetail) {
  const update = useUpdateGarment();
  const { form, fields } = useGarmentFormState({
    name: garment.name,
    categoryId: garment.categoryId,
    colorId: garment.colorId,
    season: garment.season,
    pattern: garment.pattern,
    styles: garment.styles,
    fabricIds: garment.fabricIds,
  });
  return {
    form,
    canSave: fields !== null,
    save: (onSaved: () => void) => {
      if (fields) update.mutate({ id: garment.id, fields }, { onSuccess: onSaved });
    },
    isSaving: update.isPending,
    error: update.isError ? 'No se pudieron guardar los cambios. Inténtalo de nuevo.' : null,
  };
}
