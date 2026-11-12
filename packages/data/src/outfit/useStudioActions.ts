import { recommendOutfit } from '@woven/api';
import { autoLayoutOutfit } from '@woven/core';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import { useSaveOutfit } from './useSaveOutfit';

const HOUR = 60 * 60 * 1000;
// Wait for the user to stop picking before asking the AI (one call, not one per click).
const MATCH_DEBOUNCE_MS = 700;

export type OutfitMatch =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'unavailable' }
  | {
      status: 'ready';
      score: number;
      verdict: string | null;
      suggestions: string[];
      conflicts: string[];
    };

/** AI opinion on a set of garments, requested automatically (debounced) once
 *  there are at least two. Cached per exact combination, so revisiting one costs
 *  no new AI call. Never throws: failures read as `unavailable`. */
export function useOutfitMatch(garmentIds: string[]): OutfitMatch {
  const client = useSupabaseClient();
  const key = [...garmentIds].sort().join(',');
  const [debouncedKey, setDebouncedKey] = useState(key);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKey(key), MATCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [key]);

  const ids = debouncedKey ? debouncedKey.split(',') : [];
  const query = useQuery({
    queryKey: queryKeys.outfitMatch(debouncedKey),
    queryFn: () => recommendOutfit(client, ids),
    enabled: ids.length >= 2,
    staleTime: HOUR,
    retry: 1,
  });

  if (garmentIds.length < 2) return { status: 'idle' };
  if (key !== debouncedKey || query.isPending) return { status: 'loading' };
  if (query.isError || query.data.matchScore == null) return { status: 'unavailable' };
  return {
    status: 'ready',
    score: query.data.matchScore,
    verdict: query.data.verdict,
    suggestions: query.data.suggestions,
    conflicts: query.data.conflicts,
  };
}

/** Look builder actions shared by mobile and web: live AI match for the picked
 *  garments and saving them as a look (laid out automatically). */
export function useStudioActions(userId: string, garmentIds: string[]) {
  const save = useSaveOutfit(userId);
  const match = useOutfitMatch(garmentIds);

  /** Saves the look; calls `onSaved` once persisted. */
  const saveOutfit = (name: string, onSaved: () => void) => {
    if (garmentIds.length === 0) return;
    save.mutate(
      { name: name.trim() || 'Look', items: autoLayoutOutfit(garmentIds) },
      { onSuccess: onSaved },
    );
  };

  return {
    match,
    saveOutfit,
    isSaving: save.isPending,
    saveError: save.isError ? 'No se pudo guardar el look. Inténtalo de nuevo.' : null,
  };
}
