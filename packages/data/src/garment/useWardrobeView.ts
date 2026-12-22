import {
  filterWardrobe,
  matchesWardrobeQuery,
  NO_FILTER,
  type ViewDensity,
  type WardrobeFilter,
} from '@woven/core';
import { useMemo, useState } from 'react';

import { useSemanticSearch } from '../ai/useAi';
import { useCollections } from '../collection/useCollections';
import { useProfile, useUpdateProfile } from '../profile/useProfile';
import { useGarments } from './useGarments';

const MAX_RELATED = 12;

/** State of the inventory shared by mobile and web: search, filters, collection and
 *  density (saved in the profile). */
export function useWardrobeView(userId: string) {
  const garments = useGarments(userId);
  const collections = useCollections(userId);
  const profile = useProfile(userId);
  const updateProfile = useUpdateProfile(userId);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<WardrobeFilter>(NO_FILTER);
  const [collectionId, setCollectionId] = useState<string | null>(null);
  // A collection deleted meanwhile stops filtering.
  const collection = collections.collections.find(({ id }) => id === collectionId) ?? null;
  const semantic = useSemanticSearch(query);
  const semanticIds = semantic.ids.join(',');

  const { matches, related } = useMemo(() => {
    const members = collection && new Set(collection.garmentIds);
    const base = filterWardrobe(
      (garments.data ?? []).filter((item) => !members || members.has(item.id)),
      filter,
    );
    const matching = base.filter((item) => matchesWardrobeQuery(item, query));
    const found = new Set(matching.map(({ id }) => id));
    const byId = new Map(base.map((item) => [item.id, item]));
    return {
      matches: matching,
      related: semanticIds
        .split(',')
        .flatMap((id) => (found.has(id) ? [] : (byId.get(id) ?? [])))
        .slice(0, MAX_RELATED),
    };
  }, [garments.data, collection, filter, query, semanticIds]);

  return {
    garments,
    /** Garments that match the filters and contain the text. */
    matches,
    /** Others that look like what the text means. */
    related,
    isSearching: semantic.isSearching,
    query,
    setQuery,
    filter,
    setFilter,
    collections,
    collection,
    setCollectionId,
    clear: () => {
      setQuery('');
      setFilter(NO_FILTER);
      setCollectionId(null);
    },
    density: profile.data?.viewDensity ?? 'editorial',
    setDensity: (viewDensity: ViewDensity) => updateProfile.mutate({ viewDensity }),
  };
}
