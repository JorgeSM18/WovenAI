// Prueba real (sin mocks) del flujo de imágenes de una prenda contra una pila
// Supabase en marcha + el servicio de visión (services/rembg): subir foto → quitar
// fondo → clasificar → guardar prenda → buscar → tiempo → borrar → limpiar huérfanas.
// Sin dependencias (solo fetch).
//
//   SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=… \
//     node supabase/tests/remove-background.e2e.mjs foto.jpg
//
// Crea un usuario desechable; con SUPABASE_SERVICE_ROLE_KEY lo borra al acabar.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const {
  SUPABASE_URL: base,
  SUPABASE_ANON_KEY: anon,
  SUPABASE_SERVICE_ROLE_KEY: service,
} = process.env;
const photoPath = process.argv[2];
assert(base && anon && photoPath, 'uso: SUPABASE_URL=… SUPABASE_ANON_KEY=… node … foto.jpg');

let token = anon;
async function call(path, { method = 'GET', body, headers = {}, raw = false } = {}) {
  const isJson = body !== undefined && !(body instanceof Uint8Array);
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      apikey: anon,
      Authorization: `Bearer ${token}`,
      ...(isJson ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: isJson ? JSON.stringify(body) : body,
  });
  if (raw) return res;
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok)
    throw Object.assign(new Error(`${method} ${path} → ${res.status} ${text}`), { data });
  return data;
}
const rest = (path, options) =>
  call(`/rest/v1/${path}`, { headers: { Prefer: 'return=representation' }, ...options });
const edge = (name, body) => call(`/functions/v1/${name}`, { method: 'POST', body });
const rpc = (name, body) => call(`/rest/v1/rpc/${name}`, { method: 'POST', body });
const removeBackground = (id) => edge('remove-background', { image_asset_id: id });
const step = (label) => console.log(`✓ ${label}`);

// 1 · Usuario desechable.
const email = `e2e-${randomUUID()}@woven.test`;
const session = await call('/auth/v1/signup', {
  method: 'POST',
  body: { email, password: randomUUID() },
});
token = session.access_token;
const userId = session.user.id;
assert(token, 'el alta no devolvió sesión (¿confirmación de email activada?)');

try {
  // 2 · Subir la foto original y registrar su image_asset.
  const photo = new Uint8Array(await readFile(photoPath));
  const originalKey = `${userId}/original/${randomUUID()}.jpg`;
  await call(`/storage/v1/object/images/${originalKey}`, {
    method: 'POST',
    body: photo,
    headers: { 'Content-Type': 'image/jpeg' },
  });
  const [original] = await rest('image_asset', {
    method: 'POST',
    body: {
      user_id: userId,
      storage_path: `images/${originalKey}`,
      type: 'original',
      mime: 'image/jpeg',
    },
  });
  step('foto original subida y registrada');

  // 3 · Quitar el fondo.
  const started = Date.now();
  const { processed_image_id: processedId } = await removeBackground(original.id);
  step(`fondo eliminado en ${((Date.now() - started) / 1000).toFixed(1)} s`);

  const [processed] = await rest(`image_asset?id=eq.${processedId}&select=*`);
  assert.equal(processed.type, 'processed');
  assert.equal(processed.mime, 'image/webp');
  assert.notEqual(
    processed.storage_path,
    original.storage_path,
    'el recorte no sobrescribe la original',
  );
  const download = (asset) =>
    call(`/storage/v1/object/authenticated/${asset.storage_path}`, { raw: true });
  const webp = Buffer.from(await (await download(processed)).arrayBuffer());
  assert.equal(webp.toString('latin1', 0, 4) + webp.toString('latin1', 8, 12), 'RIFFWEBP');
  assert.equal(webp.toString('latin1', 12, 16), 'VP8X');
  assert(webp[20] & 0x10, 'WebP con canal alfa');
  assert.equal(webp.byteLength, processed.bytes);
  assert.equal((await download({ storage_path: processed.thumb_path })).status, 200, 'miniatura');
  step(`recorte guardado: ${processed.width}×${processed.height}, ${webp.byteLength} bytes`);

  // 4 · Reintentar no duplica ni filas ni ficheros.
  assert.equal((await removeBackground(original.id)).processed_image_id, processedId);
  assert.equal((await removeBackground(processedId)).processed_image_id, processedId);
  const assets = await rest('image_asset?select=id,type');
  assert.equal(assets.length, 2, 'una original + un recorte');
  step('reintento idempotente (sin duplicados)');

  // 4b · Atributos: de la foto y del recorte (que añade el color).
  const classification = await edge('classify-garment', { image_asset_id: processedId });
  assert(classification.categoryName && classification.colorName, 'categoría y color');
  step(`clasificada: ${JSON.stringify(classification)}`);

  // 5 · Guardar la prenda con ambas referencias y recuperarla.
  const [category] = await rest('category?select=id&limit=1');
  const [color] = await rest('color?select=id&limit=1');
  const [garment] = await rest('garment', {
    method: 'POST',
    body: {
      user_id: userId,
      name: 'Prenda e2e',
      category_id: category.id,
      primary_color_id: color.id,
      original_image_id: original.id,
      processed_image_id: processedId,
      status: 'active',
    },
  });
  const [saved] = await rest(
    `garment?id=eq.${garment.id}&select=original_image_id,processed_image_id`,
  );
  assert.deepEqual(saved, { original_image_id: original.id, processed_image_id: processedId });
  assert.equal((await download(original)).status, 200, 'la original sigue en Storage');
  assert.equal((await download(processed)).status, 200, 'el recorte sigue en Storage');
  step('prenda guardada: conserva original y recorte');

  // 6 · Búsqueda por significado, con lo que se ha reconocido en la foto (una palabra
  // genérica como «ropa» no se parece a ninguna prenda en concreto).
  await edge('embed-garment', { garment_id: garment.id });
  const { results } = await edge('search-garments', { query: classification.item });
  assert.deepEqual(
    results.map((match) => match.id),
    [garment.id],
  );
  step('encontrada por búsqueda semántica');

  // 7 · El tiempo de hoy en una ciudad (Open-Meteo, sin clave).
  const { snapshots: weather } = await edge('get-weather', { city: 'Lisboa' });
  assert.equal(typeof weather[0].temp_c, 'number');
  step(`tiempo en Lisboa: ${weather[0].temp_c} °C, ${weather[0].condition}`);

  // 8 · Borrar la prenda deja sus imágenes huérfanas, y así se identifican.
  const unused = await rpc('delete_garment', { g: garment.id });
  assert.deepEqual(unused.sort(), [original.id, processedId].sort());
  assert.equal((await rest(`garment?id=eq.${garment.id}&deleted_at=is.null&select=id`)).length, 0);
  step('prenda eliminada');

  // 9 · Una imagen ajena o inexistente se rechaza.
  await assert.rejects(removeBackground(randomUUID()), /image_not_found/);
  step('imagen inexistente rechazada');
} finally {
  if (service) {
    token = service;
    const files = await call(`/storage/v1/object/list/images`, {
      method: 'POST',
      body: { prefix: `${userId}/`, limit: 100 },
    }).catch(() => []);
    for (const folder of files) {
      const inner = await call(`/storage/v1/object/list/images`, {
        method: 'POST',
        body: { prefix: `${userId}/${folder.name}/`, limit: 100 },
      });
      const prefixes = inner.map((file) => `${userId}/${folder.name}/${file.name}`);
      if (prefixes.length > 0) {
        await call('/storage/v1/object/images', { method: 'DELETE', body: { prefixes } });
      }
    }
    await call(`/auth/v1/admin/users/${userId}`, { method: 'DELETE' });
    step('usuario de prueba y sus ficheros borrados');
  }
}
console.log('OK');
