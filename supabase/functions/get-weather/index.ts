// T-0801 · Edge Function: weather for a trip's days, or for today in a city
// (Open-Meteo, keyless). A trip's forecast is cached in weather_snapshot for 3 h.
// Weather is a complement: any failure returns what is cached, or nothing.
import { z } from 'npm:zod@3';

import { HttpError, serveJson, takeQuota, type Caller } from '../_shared/http.ts';

const CACHE_TTL_MS = 3 * 60 * 60 * 1000;
const TIMEOUT_MS = 8_000;
// What the forecast API covers around today; asking for more fails the whole call.
const DAYS_BACK = 60;
const DAYS_AHEAD = 15;

const bodySchema = z.union([
  z.object({ trip_id: z.string().uuid() }),
  z.object({ city: z.string().trim().min(1).max(80) }),
]);

// WMO weather codes → short condition text (Spanish, shown as-is in the app).
const CONDITIONS: Record<number, string> = {
  0: 'Despejado',
  1: 'Casi despejado',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Niebla',
  48: 'Niebla',
  51: 'Llovizna',
  53: 'Llovizna',
  55: 'Llovizna',
  61: 'Lluvia',
  63: 'Lluvia',
  65: 'Lluvia intensa',
  71: 'Nieve',
  73: 'Nieve',
  75: 'Nevada intensa',
  80: 'Chubascos',
  81: 'Chubascos',
  82: 'Chubascos fuertes',
  95: 'Tormenta',
};

const geoSchema = z.object({
  results: z
    .array(z.object({ name: z.string(), latitude: z.number(), longitude: z.number() }))
    .optional(),
});
const forecastSchema = z.object({
  daily: z.object({
    time: z.array(z.string()),
    temperature_2m_max: z.array(z.number().nullable()),
    weather_code: z.array(z.number().nullable()),
  }),
});

type Snapshot = { date: string; temp_c: number | null; condition: string | null; location: string };

async function getJson<S extends z.ZodTypeAny>(url: URL, schema: S): Promise<z.infer<S>> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${url.hostname} ${res.status}`);
  return schema.parse(await res.json());
}

async function forecast(place: string, range: Record<string, string>): Promise<Snapshot[]> {
  const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
  geoUrl.search = new URLSearchParams({ name: place, count: '1', language: 'es' }).toString();
  const found = (await getJson(geoUrl, geoSchema)).results?.[0];
  if (!found) return [];

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(found.latitude),
    longitude: String(found.longitude),
    daily: 'temperature_2m_max,weather_code',
    timezone: 'auto',
    ...range,
  }).toString();
  const { daily } = await getJson(url, forecastSchema);
  return daily.time.map((date, i) => ({
    date,
    temp_c: daily.temperature_2m_max[i] ?? null,
    condition: CONDITIONS[daily.weather_code[i] ?? -1] ?? null,
    location: found.name,
  }));
}

const dayFromNow = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

async function tripWeather(caller: Caller, tripId: string): Promise<Snapshot[]> {
  const { client } = caller;
  const { data: trip } = await client
    .from('trip')
    .select('destination, start_date, end_date')
    .eq('id', tripId)
    .maybeSingle();
  if (!trip) throw new HttpError(404, 'trip_not_found');

  const { data } = await client
    .from('weather_snapshot')
    .select('date, temp_c, condition, location, fetched_at')
    .eq('trip_id', tripId)
    .order('date', { ascending: true });
  const cached = data ?? [];
  const isFresh = (row: { fetched_at: string }) =>
    Date.now() - Date.parse(row.fetched_at) < CACHE_TTL_MS;
  if (cached.length > 0 && cached.every(isFresh)) return cached;

  const start = [trip.start_date, dayFromNow(-DAYS_BACK)].sort()[1];
  const end = [trip.end_date, dayFromNow(DAYS_AHEAD)].sort()[0];
  if (start > end) return cached; // too far away to have a forecast
  try {
    await takeQuota(caller, 'weather');
    const snapshots = await forecast(trip.destination, { start_date: start, end_date: end });
    if (snapshots.length === 0) return cached;
    await client.from('weather_snapshot').delete().eq('trip_id', tripId);
    await client
      .from('weather_snapshot')
      .insert(snapshots.map((snapshot) => ({ ...snapshot, trip_id: tripId })));
    return snapshots;
  } catch (err) {
    console.error('get-weather', err);
    return cached;
  }
}

serveJson(bodySchema, async (body, caller) => {
  if ('trip_id' in body) return { snapshots: await tripWeather(caller, body.trip_id) };
  await takeQuota(caller, 'weather');
  const snapshots = await forecast(body.city, { forecast_days: '1' }).catch((err: unknown) => {
    console.error('get-weather', err);
    return [];
  });
  return { snapshots };
});
