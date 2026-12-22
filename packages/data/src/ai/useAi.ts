import { getWeather, searchGarments, type WeatherSnapshot } from '@woven/api';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';

const HOUR = 60 * 60 * 1000;

/** Weather for a trip's days (Open-Meteo via Edge, cached). */
export function useTripWeather(tripId: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.tripWeather(tripId),
    queryFn: () => getWeather(client, { tripId }),
    enabled: tripId.length > 0,
    staleTime: HOUR,
  });
}

/** Today's weather in the user's city; null while unknown or without a city. */
export function useTodayWeather(city: string | null): WeatherSnapshot | null {
  const client = useSupabaseClient();
  const query = useQuery({
    queryKey: queryKeys.todayWeather(city ?? ''),
    queryFn: () => getWeather(client, { city: city ?? '' }),
    enabled: Boolean(city),
    staleTime: HOUR,
  });
  return query.data?.[0] ?? null;
}

const SEARCH_DEBOUNCE_MS = 500;
const MIN_QUERY = 3;

/** Garment ids whose image matches what the text means ("algo para una boda"),
 *  best first. A complement of the text search: any failure reads as no results. */
export function useSemanticSearch(text: string): { ids: string[]; isSearching: boolean } {
  const client = useSupabaseClient();
  const query = text.trim();
  const [debounced, setDebounced] = useState(query);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);
  const enabled = debounced.length >= MIN_QUERY;
  const search = useQuery({
    queryKey: queryKeys.semanticSearch(debounced.toLowerCase()),
    queryFn: () => searchGarments(client, debounced),
    enabled,
    staleTime: HOUR,
    retry: false,
  });
  const isCurrent = query === debounced;
  return {
    ids: isCurrent && enabled ? (search.data ?? []).map((match) => match.id) : [],
    isSearching: query.length >= MIN_QUERY && (!isCurrent || search.isLoading),
  };
}
