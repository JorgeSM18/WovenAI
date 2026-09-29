import type { OutfitRecommendation } from '@woven/api';
import { useEffect, useState } from 'react';

import { useRecommendOutfit } from '../ai/useAi';
import { useSaveOutfit } from './useSaveOutfit';

type StudioItem = {
  garmentId: string;
  posX: number;
  posY: number;
  zIndex: number;
  rotation: number;
  scale: number;
};

/** Studio actions shared by mobile and web: AI match score (valid only for the
 *  exact set of garments, so it resets when the set changes) and saving the
 *  composition. The draft itself lives in @woven/store. */
export function useStudioActions(userId: string, items: StudioItem[]) {
  const save = useSaveOutfit(userId);
  const recommend = useRecommendOutfit();
  const [recommendation, setRecommendation] = useState<OutfitRecommendation | null>(null);

  const itemsKey = items
    .map((item) => item.garmentId)
    .sort()
    .join(',');
  useEffect(() => setRecommendation(null), [itemsKey]);

  const analyze = () => {
    if (items.length < 2) return;
    recommend.mutate(
      items.map((item) => item.garmentId),
      { onSuccess: setRecommendation },
    );
  };

  /** Saves the look; calls `onSaved` once persisted. */
  const saveOutfit = (name: string, onSaved: () => void) => {
    if (items.length === 0) return;
    save.mutate(
      {
        name: name.trim() || 'Look',
        items: items.map(({ garmentId, posX, posY, zIndex, rotation, scale }) => ({
          garmentId,
          posX,
          posY,
          zIndex,
          rotation,
          scale,
        })),
      },
      { onSuccess: onSaved },
    );
  };

  return {
    /** Shape for OutfitMatchPanel. */
    match: recommendation
      ? {
          score: recommendation.matchScore,
          suggestions: recommendation.suggestions,
          conflicts: recommendation.conflicts,
        }
      : null,
    analyze,
    isAnalyzing: recommend.isPending,
    saveOutfit,
    isSaving: save.isPending,
    saveError: save.isError ? 'No se pudo guardar el look. Inténtalo de nuevo.' : null,
  };
}
