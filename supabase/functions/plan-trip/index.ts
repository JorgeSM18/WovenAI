// Edge Function: "Preparar maleta con IA". Proposes one look per trip day from
// the user's own wardrobe, using the stored forecast, while reusing garments so
// the suitcase stays small. Only garment *metadata* is sent to Gemini — never
// photos (ADR-016). The client validates the proposal (sanitizeTripPlan) and
// the user must accept it before anything is saved. Failures return
// `unavailable` (never blocks). Requires GEMINI_KEY. Runs on Supabase Edge (Deno).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

const MODEL = 'gemini-3.8-flash';
const PROMPT_VERSION = 'plan-trip-v1';
const MAX_GARMENTS = 120;
const PROMPT =
  'You are a travel stylist packing a suitcase from the garments a user owns. ' +
  'For each trip day, pick one complete outfit (typically a top, a bottom and ' +
  'footwear; add outerwear when it is cold or rainy) using ONLY the garment ' +
  'codes listed. Reuse versatile garments across days so the suitcase stays ' +
  "small, and dress for each day's forecast (or the season when there is no " +
  'forecast). Return JSON: {"days":[{"date":"YYYY-MM-DD","garments":["g1",...],' +
  '"note":"one short sentence in Spanish (Spain) explaining the look"}]} with ' +
  'one entry per trip day.';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  // supabase-js also sends apikey + x-client-info; browsers reject the call otherwise.
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const bodySchema = z.object({ trip_id: z.string().uuid() });

const geminiSchema = z.object({
  days: z.array(
    z.object({
      date: z.string(),
      garments: z.array(z.string()),
      note: z.string().nullable().optional(),
    }),
  ),
});

function json(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const UNAVAILABLE = { status: 'unavailable', days: [] };

/** All YYYY-MM-DD dates from start to end inclusive. */
function datesBetween(start: string, end: string): string[] {
  const dates: string[] = [];
  const current = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (current <= last && dates.length < 60) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'missing_authorization' }, 401);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const geminiKey = Deno.env.get('GEMINI_KEY');
  if (!url || !anonKey) return json({ error: 'server_misconfigured' }, 500);
  if (!geminiKey) return json(UNAVAILABLE, 200);

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return json({ error: 'invalid_body' }, 400);
  }

  // User-scoped client: RLS limits every read to the caller's own rows.
  const client = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  try {
    const { data: trip, error: tripError } = await client
      .from('trip')
      .select('destination, start_date, end_date')
      .eq('id', body.trip_id)
      .single();
    if (tripError || !trip) return json({ error: 'trip_not_found' }, 404);

    const [garmentsResult, weatherResult] = await Promise.all([
      client
        .from('garment')
        .select('id, name, season, category_id, primary_color_id')
        .is('deleted_at', null)
        .limit(MAX_GARMENTS),
      client.from('weather_snapshot').select('date, temp_c, condition').eq('trip_id', body.trip_id),
    ]);
    const garments = garmentsResult.data ?? [];
    if (garments.length < 2) return json({ status: 'not_enough_garments', days: [] }, 200);

    const categoryIds = [...new Set(garments.map((g) => g.category_id))];
    const colorIds = [...new Set(garments.map((g) => g.primary_color_id))];
    const [categories, colors] = await Promise.all([
      client.from('category').select('id, name').in('id', categoryIds),
      client.from('color').select('id, name').in('id', colorIds),
    ]);
    const categoryName = new Map((categories.data ?? []).map((c) => [c.id, c.name]));
    const colorName = new Map((colors.data ?? []).map((c) => [c.id, c.name]));

    // Short codes instead of UUIDs: fewer tokens and no invented ids.
    const codeToId = new Map<string, string>();
    const wardrobe = garments
      .map((g, index) => {
        const code = `g${index + 1}`;
        codeToId.set(code, g.id);
        return [
          `${code}: ${g.name}`,
          categoryName.get(g.category_id),
          colorName.get(g.primary_color_id),
          g.season,
        ]
          .filter(Boolean)
          .join(' · ');
      })
      .join('\n');

    const forecast = new Map((weatherResult.data ?? []).map((w) => [w.date, w]));
    const days = datesBetween(trip.start_date, trip.end_date)
      .map((date) => {
        const w = forecast.get(date);
        const weather = w
          ? [w.temp_c != null ? `${Math.round(Number(w.temp_c))}°C` : null, w.condition]
              .filter(Boolean)
              .join(', ')
          : 'no forecast';
        return `${date}: ${weather}`;
      })
      .join('\n');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        // Key in a header, not the URL, so it never lands in request logs.
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `${PROMPT}\n\nDestination: ${trip.destination}\n\nTrip days:\n${days}\n\nWardrobe:\n${wardrobe}`,
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      },
    );
    if (!response.ok) {
      console.error('plan-trip gemini', response.status, await response.text());
      return json(UNAVAILABLE, 200);
    }
    const payload = await response.json();

    // Cost instrumentation (§ AI): token usage per call.
    console.log('plan-trip', PROMPT_VERSION, JSON.stringify(payload.usageMetadata ?? {}));

    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string') return json(UNAVAILABLE, 200);
    const parsed = geminiSchema.safeParse(JSON.parse(text));
    if (!parsed.success) return json(UNAVAILABLE, 200);

    return json(
      {
        status: 'ok',
        days: parsed.data.days.map((day) => ({
          date: day.date,
          garmentIds: day.garments
            .map((code) => codeToId.get(code))
            .filter((id): id is string => Boolean(id)),
          note: day.note ?? null,
        })),
      },
      200,
    );
  } catch (err) {
    console.error('plan-trip failed', err);
    return json(UNAVAILABLE, 200);
  }
});
