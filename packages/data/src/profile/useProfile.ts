import { deleteAccount } from '@woven/api';
import { generateUsername, type Profile, type ProfileUpdate } from '@woven/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useGarmentCount } from '../garment/useGarments';
import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import { getProfile, signedAvatarUrl, updateProfile } from './profileRepository';

/** Reads the current user's profile. Disabled until a userId is known. */
export function useProfile(userId: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => getProfile(client, userId),
    enabled: userId.length > 0,
  });
}

/** Permanently deletes the account and all its data (irreversible). Caller
 *  should sign out on success — the session is invalid afterwards. */
export function useDeleteAccount() {
  const client = useSupabaseClient();
  return useMutation({ mutationFn: () => deleteAccount(client) });
}

/** Signed URL for any of the caller's image assets (avatar, garment cutout…).
 *  Disabled until an asset id exists. */
export function useImageUrl(assetId: string | null) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.imageUrl(assetId ?? ''),
    queryFn: () => (assetId ? signedAvatarUrl(client, assetId) : null),
    enabled: Boolean(assetId),
    staleTime: 50 * 60 * 1000,
  });
}

/** Updates the profile with an optimistic cache write and rollback on error. */
export function useUpdateProfile(userId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  const key = queryKeys.profile(userId);

  return useMutation({
    mutationFn: (patch: ProfileUpdate) => updateProfile(client, userId, patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Profile>(key);
      if (previous) {
        queryClient.setQueryData<Profile>(key, { ...previous, ...patch });
      }
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** Whether to welcome the user (first run with an empty wardrobe); null while unknown. */
export function useNeedsOnboarding(userId: string): boolean | null {
  const profile = useProfile(userId);
  const garments = useGarmentCount(userId);
  if (!profile.isSuccess || !garments.isSuccess) return null;
  return !profile.data.hasCompletedOnboarding && garments.data === 0;
}

/** Gives accounts without a username a random, changeable one (once per mount). */
export function useEnsureUsername(userId: string) {
  const profile = useProfile(userId);
  const update = useUpdateProfile(userId);
  const seeded = useRef(false);
  const missing = profile.isSuccess && !profile.data.displayName;
  useEffect(() => {
    if (missing && !seeded.current) {
      seeded.current = true;
      update.mutate({ displayName: generateUsername() });
    }
  }, [missing, update]);
}
