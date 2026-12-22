import { z } from 'zod';

import type { WovenClient } from '../client';
import { edgeError } from './edgeError';

const FN = 'get-weather';

export const weatherSnapshotSchema = z.object({
  date: z.string(),
  temp_c: z.number().nullable(),
  condition: z.string().nullable(),
  location: z.string().nullable(),
});

const getWeatherResultSchema = z.object({ snapshots: z.array(weatherSnapshotSchema) });

export type WeatherSnapshot = z.infer<typeof weatherSnapshotSchema>;

/** Weather for a trip's days, or for today in a city, via the `get-weather` Edge
 *  Function (Open-Meteo). Days without a forecast yet are left out. */
export async function getWeather(
  client: WovenClient,
  place: { tripId: string } | { city: string },
): Promise<WeatherSnapshot[]> {
  const body = 'tripId' in place ? { trip_id: place.tripId } : { city: place.city };
  const { data, error } = await client.functions.invoke(FN, { body });
  if (error) throw await edgeError(FN, error);
  return getWeatherResultSchema.parse(data).snapshots;
}
