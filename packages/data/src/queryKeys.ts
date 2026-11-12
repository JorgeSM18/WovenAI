// Central query-key factory (one source of truth for cache keys/invalidation).
export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  avatarUrl: (assetId: string) => ['avatar-url', assetId] as const,
  garmentCount: (userId: string) => ['garment', userId, 'count'] as const,
  garments: (userId: string) => ['garment', userId, 'list'] as const,
  forgottenGarments: (userId: string) => ['garment', userId, 'forgotten'] as const,
  /** Garments still waiting for their background-removed image. */
  pendingCutouts: (userId: string) => ['garment', userId, 'pending-cutouts'] as const,
  garment: (id: string) => ['garment', 'detail', id] as const,
  outfits: (userId: string) => ['outfit', userId, 'list'] as const,
  outfit: (id: string) => ['outfit', 'detail', id] as const,
  stylePreferences: (userId: string) => ['style-preference', userId] as const,
  categories: () => ['category'] as const,
  colors: () => ['color'] as const,
  trips: (userId: string) => ['trip', userId, 'list'] as const,
  trip: (id: string) => ['trip', 'detail', id] as const,
  tripGarments: (tripId: string) => ['trip', tripId, 'garments'] as const,
  tripDays: (tripId: string) => ['trip', tripId, 'days'] as const,
  tripWeather: (tripId: string) => ['trip', tripId, 'weather'] as const,
  /** AI match for an exact set of garments (sorted ids → one cache entry per combination). */
  outfitMatch: (sortedGarmentIds: string) => ['outfit-match', sortedGarmentIds] as const,
};
