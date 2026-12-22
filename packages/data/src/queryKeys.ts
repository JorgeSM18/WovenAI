// Central query-key factory (one source of truth for cache keys/invalidation).
export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  imageUrl: (assetId: string) => ['image-url', assetId] as const,
  /** Everything about garments: list, details, pending work. */
  allGarments: () => ['garment'] as const,
  garments: (userId: string) => ['garment', userId, 'list'] as const,
  /** Garments whose cutout or search embedding is still to be produced. */
  pendingImageWork: (userId: string) => ['garment', userId, 'pending-images'] as const,
  garment: (id: string) => ['garment', 'detail', id] as const,
  similarGarments: (id: string) => ['garment', 'similar', id] as const,
  semanticSearch: (query: string) => ['garment', 'search', query] as const,
  collections: (userId: string) => ['collection', userId] as const,
  allOutfits: () => ['outfit'] as const,
  outfits: (userId: string) => ['outfit', userId, 'list'] as const,
  outfit: (id: string) => ['outfit', 'detail', id] as const,
  stylePreferences: (userId: string) => ['style-preference', userId] as const,
  categories: () => ['category'] as const,
  colors: () => ['color'] as const,
  fabrics: () => ['fabric'] as const,
  allTrips: () => ['trip'] as const,
  trips: (userId: string) => ['trip', userId, 'list'] as const,
  trip: (id: string) => ['trip', 'detail', id] as const,
  tripGarments: (tripId: string) => ['trip', tripId, 'garments'] as const,
  tripDays: (tripId: string) => ['trip', tripId, 'days'] as const,
  tripWeather: (tripId: string) => ['trip', tripId, 'weather'] as const,
  todayWeather: (city: string) => ['weather', city] as const,
};
