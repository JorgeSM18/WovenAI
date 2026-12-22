import {
  autoLayoutOutfit,
  localIsoDate,
  reviewOutfit,
  suggestOutfit,
  type DayWeather,
  type OutfitReview,
} from '@woven/core';
import { useMemo } from 'react';

import { useTodayWeather } from '../ai/useAi';
import type { WardrobeItem } from '../garment/garmentRepository';
import { useGarments } from '../garment/useGarments';
import { useProfile } from '../profile/useProfile';
import { useStylePreferences } from '../stylePreference/useStylePreferences';
import type { OutfitItemInput } from './outfitRepository';
import { useOutfit, useSaveOutfit } from './useSaveOutfit';

/** Look builder actions shared by mobile and web: the stylist's opinion of the picked
 *  garments (computed on the device) and saving or updating the look. */
export function useStudioActions(
  userId: string,
  items: Required<OutfitItemInput>[],
  outfitId: string | null = null,
) {
  const save = useSaveOutfit();
  const garments = useGarments(userId);
  const wardrobe = garments.data;
  const saved = useOutfit(outfitId ?? '');

  // Garments deleted since they were picked are left out, unless the saved look keeps them.
  const garmentById = new Map((wardrobe ?? []).map((garment) => [garment.id, garment]));
  const savedById = new Map((saved.data?.items ?? []).map((item) => [item.garmentId, item]));
  const canvas = items.flatMap((item) => {
    const garment = garmentById.get(item.garmentId) ?? savedById.get(item.garmentId);
    return garment ? [{ ...item, name: garment.name, thumbnailUrl: garment.thumbnailUrl }] : [];
  });
  const ids = canvas.map((item) => item.garmentId).join(',');

  const review = useMemo((): OutfitReview | null => {
    const picked = new Set(ids.split(','));
    const look = (wardrobe ?? []).filter((garment) => picked.has(garment.id));
    return look.length >= 2 ? reviewOutfit(look, wardrobe ?? []) : null;
  }, [wardrobe, ids]);

  return {
    review,
    /** The look with what the canvas needs to draw it. */
    canvas,
    /** The wardrobe to pick from. */
    garments,
    /** Saves the look; calls `onSaved` with its id once persisted. */
    saveOutfit: (name: string, onSaved: (id: string) => void) => {
      if (canvas.length === 0) return;
      save.mutate(
        {
          id: outfitId,
          input: { name: name.trim() || 'Look', matchScore: review?.score ?? null, items: canvas },
        },
        { onSuccess: onSaved },
      );
    },
    isSaving: save.isPending,
    saveError: save.isError ? 'No se pudo guardar el look. Inténtalo de nuevo.' : null,
  };
}

export type TodayLook = {
  garments: WardrobeItem[];
  weather: (DayWeather & { location: string | null }) | null;
};

/** "El look de hoy": the stylist's pick for today's weather and the user's styles.
 *  `skip` moves to the next proposal. `look` is null if the wardrobe can't make one. */
export function useTodayLook(userId: string, skip = 0) {
  const wardrobe = useGarments(userId);
  const styles = useStylePreferences(userId);
  const profile = useProfile(userId);
  const snapshot = useTodayWeather(profile.data?.homeCity ?? null);
  const save = useSaveOutfit();

  const look = useMemo((): TodayLook | null => {
    const items = wardrobe.data ?? [];
    const weather = snapshot && {
      tempC: snapshot.temp_c,
      condition: snapshot.condition,
      location: snapshot.location,
    };
    // Another proposal: rest the garments of the ones already seen.
    const seen = new Map<string, number>();
    let proposal: ReturnType<typeof suggestOutfit> = null;
    for (let round = 0; round <= skip; round++) {
      proposal = suggestOutfit(items, {
        date: localIsoDate(),
        weather,
        preferredStyles: (styles.data ?? []).map((style) => style.tag),
        bonus: (garment) => -12 * (seen.get(garment.id) ?? 0),
      });
      proposal?.forEach(({ id }) => seen.set(id, (seen.get(id) ?? 0) + 1));
    }
    if (!proposal) return null;
    const byId = new Map(items.map((item) => [item.id, item]));
    return { weather, garments: proposal.flatMap(({ id }) => byId.get(id) ?? []) };
  }, [wardrobe.data, styles.data, snapshot, skip]);

  return {
    look,
    isLoading: wardrobe.isLoading,
    /** Keeps today's proposal as one of the user's looks. */
    save: (onSaved: (id: string) => void) => {
      if (!look) return;
      const { score } = reviewOutfit(look.garments, wardrobe.data ?? [], look.weather);
      const items = autoLayoutOutfit(look.garments);
      save.mutate(
        { id: null, input: { name: 'Look del día', matchScore: score, items } },
        { onSuccess: onSaved },
      );
    },
    isSaving: save.isPending,
    saveError: save.isError ? 'No se pudo guardar el look. Inténtalo de nuevo.' : null,
  };
}
