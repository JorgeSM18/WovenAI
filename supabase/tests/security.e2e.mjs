// Ataques reales contra la API con dos cuentas de prueba: lo que un usuario (o nadie)
// NO debe poder hacer. Solo para un Supabase local: crea y borra sus propias cuentas.
//
//   SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=<anon> \
//   SUPABASE_SERVICE_ROLE_KEY=<service_role> node supabase/tests/security.e2e.mjs
//
// Las funciones que solo prueban permisos no necesitan el servicio de visión.
import { randomUUID } from 'node:crypto';

const {
  SUPABASE_URL: url,
  SUPABASE_ANON_KEY: anon,
  SUPABASE_SERVICE_ROLE_KEY: service,
} = process.env;
if (!url || !anon || !service) throw new Error('Faltan variables: ver la cabecera del fichero.');
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(url)) {
  throw new Error('Esta prueba solo se ejecuta contra un Supabase local.');
}

const PASSWORD = `Prueba-${randomUUID()}`;
const JPEG = Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9', 'hex');
let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? '✓' : '✗ FALLO'} ${name}${ok || !detail ? '' : ` — ${detail}`}`);
};

/** Petición a la API como `token`; nunca lanza: devuelve estado y cuerpo. */
async function call(path, { token = anon, method = 'GET', body, headers = {}, raw } = {}) {
  const res = await fetch(url + path, {
    method,
    headers: {
      apikey: token === service ? service : anon,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    // no es JSON
  }
  return { status: res.status, ok: res.ok, data, headers: res.headers };
}
const rest = (token, path, options = {}) =>
  call(`/rest/v1/${path}`, {
    token,
    ...options,
    headers: { Prefer: 'return=representation', ...options.headers },
  });
const edge = (token, name, body) =>
  call(`/functions/v1/${name}`, { token, method: 'POST', body: body ?? {} });
const upload = (token, key, raw, type = 'image/jpeg') =>
  call(`/storage/v1/object/images/${key}`, {
    token,
    method: 'POST',
    raw,
    headers: { 'Content-Type': type },
  });
const nothing = ({ ok, data }) => !ok || (Array.isArray(data) && data.length === 0);

const users = [];
async function newUser(label) {
  const email = `${label}-${randomUUID()}@woven.test`;
  const { data } = await call('/auth/v1/admin/users', {
    token: service,
    method: 'POST',
    body: { email, password: PASSWORD, email_confirm: true },
  });
  const user = { id: data.id, email, ...(await signIn(email, PASSWORD)) };
  users.push(user);
  return user;
}
async function signIn(email, password) {
  const { data } = await call('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: { email, password },
  });
  return { token: data.access_token, refresh: data.refresh_token };
}
const refresh = (refresh_token) =>
  call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token } });

try {
  const a = await newUser('a');
  const b = await newUser('b');

  // --- Datos de A ---------------------------------------------------------------
  const photo = `${a.id}/original/${randomUUID()}.jpg`;
  check('A sube una foto a su carpeta', (await upload(a.token, photo, JPEG)).ok);
  const asset = (
    await rest(a.token, 'image_asset', {
      method: 'POST',
      body: { user_id: a.id, storage_path: `images/${photo}`, type: 'original' },
    })
  ).data[0];
  const [category] = (await rest(a.token, 'category?select=id&limit=1')).data;
  const [color] = (await rest(a.token, 'color?select=id&limit=1')).data;
  const garment = (
    await rest(a.token, 'garment', {
      method: 'POST',
      body: {
        user_id: a.id,
        name: 'Prenda de A',
        category_id: category.id,
        primary_color_id: color.id,
        original_image_id: asset.id,
      },
    })
  ).data[0];
  check('A crea una prenda', Boolean(garment?.id));

  // --- Sin cuenta -----------------------------------------------------------------
  const tables = ['profile', 'garment', 'image_asset', 'outfit', 'trip', 'collection', 'ai_usage'];
  for (const table of [...tables, 'category']) {
    check(`anónimo no lee ${table}`, nothing(await rest(anon, `${table}?select=*`)));
  }
  check(
    'anónimo no descarga la foto',
    !(await call(`/storage/v1/object/authenticated/images/${photo}`)).ok,
  );
  check(
    'la foto no tiene URL pública',
    !(await call(`/storage/v1/object/public/images/${photo}`)).ok,
  );
  const functions = [
    'classify-garment',
    'delete-account',
    'embed-garment',
    'get-weather',
    'remove-background',
    'search-garments',
    'sign-upload',
  ];
  for (const name of functions) {
    for (const [who, token] of [
      ['sin token', null],
      ['con la clave pública', anon],
      ['con un token inventado', `${a.token.slice(0, -6)}AAAAAA`],
    ]) {
      const { status } = await edge(token, name, { type: 'original', mime: 'image/jpeg' });
      check(`${name} ${who} → 401`, status === 401, String(status));
    }
  }

  // --- B contra los datos de A --------------------------------------------------------
  check('B no lee la prenda de A', nothing(await rest(b.token, `garment?id=eq.${garment.id}`)));
  check(
    'B no cambia la prenda de A',
    nothing(
      await rest(b.token, `garment?id=eq.${garment.id}`, { method: 'PATCH', body: { name: 'x' } }),
    ),
  );
  check(
    'B no borra la prenda de A',
    nothing(await rest(b.token, `garment?id=eq.${garment.id}`, { method: 'DELETE' })),
  );
  check(
    'A no puede regalar su prenda a B',
    nothing(
      await rest(a.token, `garment?id=eq.${garment.id}`, {
        method: 'PATCH',
        body: { user_id: b.id },
      }),
    ),
  );
  check(
    'B no descarga la foto de A',
    !(await call(`/storage/v1/object/authenticated/images/${photo}`, { token: b.token })).ok,
  );
  check(
    'B no firma una URL de la foto de A',
    !(
      await call(`/storage/v1/object/sign/images/${photo}`, {
        token: b.token,
        method: 'POST',
        body: { expiresIn: 60 },
      })
    ).ok,
  );
  check(
    'B no lista la carpeta de A',
    nothing(
      await call('/storage/v1/object/list/images', {
        token: b.token,
        method: 'POST',
        body: { prefix: `${a.id}/original`, limit: 100 },
      }),
    ),
  );
  check(
    'B no escribe en la carpeta de A',
    !(await upload(b.token, `${a.id}/original/intruso.jpg`, JPEG)).ok,
  );
  check(
    'B no llega a la carpeta de A con ../',
    !(await upload(b.token, `${b.id}%2F..%2F${a.id}%2Foriginal%2Fintruso.jpg`, JPEG)).ok,
  );
  await call('/storage/v1/object/images', {
    token: b.token,
    method: 'DELETE',
    body: { prefixes: [photo] },
  });
  check(
    'B no borra la foto de A',
    (await call(`/storage/v1/object/authenticated/images/${photo}`, { token: a.token })).ok,
  );
  for (const path of [`images/${photo}`, `images/${b.id}/../${photo}`]) {
    const forged = await rest(b.token, 'image_asset', {
      method: 'POST',
      body: { user_id: b.id, storage_path: path, type: 'original' },
    });
    const id = forged.ok ? forged.data[0].id : randomUUID();
    const result = await edge(b.token, 'classify-garment', { image_asset_id: id });
    check(
      `B no procesa la foto de A como suya (${path.includes('..') ? '../' : 'directa'})`,
      !result.ok,
    );
  }
  for (const name of ['remove-background', 'classify-garment']) {
    const { status } = await edge(b.token, name, { image_asset_id: asset.id });
    check(`${name} de B sobre la foto de A → 404`, status === 404, String(status));
  }
  check(
    'embed-garment de B sobre la prenda de A → 404',
    (await edge(b.token, 'embed-garment', { garment_id: garment.id })).status === 404,
  );

  // --- Lo que afecta a todos ------------------------------------------------------------
  const brand = await rest(b.token, 'brand', {
    method: 'POST',
    body: { name: `Marca ${randomUUID()}`, is_global: true, user_id: b.id },
  });
  check('B no publica una marca visible para todos', !brand.ok);
  if (brand.ok) await rest(b.token, `brand?id=eq.${brand.data[0].id}`, { method: 'DELETE' });
  check(
    'B no escribe en las tablas de referencia',
    !(await rest(b.token, 'color', { method: 'POST', body: { name: 'x', hex: '#000000' } })).ok,
  );
  const target = `futura-${randomUUID()}@woven.test`;
  await rest(b.token, `profile?id=eq.${b.id}`, { method: 'PATCH', body: { email: target } });
  const signup = await call('/auth/v1/admin/users', {
    token: service,
    method: 'POST',
    body: { email: target, password: PASSWORD, email_confirm: true },
  });
  check('B no puede bloquear el registro de otro correo', signup.ok, JSON.stringify(signup.data));
  if (signup.ok) users.push({ id: signup.data.id });
  check(
    'B no borra su perfil dejando la cuenta a medias',
    nothing(await rest(b.token, `profile?id=eq.${b.id}`, { method: 'DELETE' })),
  );

  // --- Entradas maliciosas ----------------------------------------------------------------
  const html = Buffer.from('<script>alert(1)</script>');
  check(
    'no se sube HTML',
    !(await upload(b.token, `${b.id}/original/x.html`, html, 'text/html')).ok,
  );
  check(
    'no se sube SVG',
    !(await upload(b.token, `${b.id}/original/x.svg`, '<svg onload="alert(1)"/>', 'image/svg+xml'))
      .ok,
  );
  check(
    'no se suben más de 20 MB',
    !(await upload(b.token, `${b.id}/original/big.jpg`, Buffer.alloc(21 * 1024 * 1024))).ok,
  );
  const disguised = `${b.id}/original/${randomUUID()}.jpg`;
  if ((await upload(b.token, disguised, html)).ok) {
    const back = await call(`/storage/v1/object/authenticated/images/${disguised}`, {
      token: b.token,
    });
    check(
      'un HTML disfrazado de JPG nunca se sirve como HTML',
      back.headers.get('content-type') === 'image/jpeg',
      String(back.headers.get('content-type')),
    );
  }
  for (const [name, body] of [
    ['remove-background', { image_asset_id: "' or 1=1 --" }],
    ['search-garments', { query: 'x'.repeat(5000) }],
    ['get-weather', { city: '' }],
    ['get-weather', { trip_id: 'http://169.254.169.254/' }],
    ['sign-upload', { type: '../../etc', mime: 'text/html' }],
  ]) {
    const { status } = await edge(b.token, name, body);
    check(`${name} rechaza ${JSON.stringify(body).slice(0, 48)}`, status === 400, String(status));
  }
  check(
    'un filtro con SQL no se ejecuta',
    (await rest(b.token, `garment?name=eq.${encodeURIComponent("'; drop table garment;--")}`)).ok,
  );
  check(
    'un texto desmedido se rechaza',
    !(
      await rest(b.token, 'trip', {
        method: 'POST',
        body: {
          user_id: b.id,
          destination: 'x'.repeat(100_000),
          start_date: '2026-10-01',
          end_date: '2026-10-02',
        },
      })
    ).ok,
  );

  // --- Abuso ------------------------------------------------------------------------------
  await edge(b.token, 'get-weather', { city: 'Lisboa' });
  await edge(b.token, 'sign-upload', { type: 'original', mime: 'image/jpeg' });
  const usage = (await rest(b.token, 'ai_usage?select=fn')).data.map((row) => row.fn);
  check('el clima por ciudad tiene límite de uso', usage.includes('weather'));
  check('las subidas firmadas tienen límite de uso', usage.includes('upload'));

  // --- Sesiones y cuenta --------------------------------------------------------------------
  const weak = await call('/auth/v1/signup', {
    method: 'POST',
    body: { email: `debil-${randomUUID()}@woven.test`, password: '1234567' },
  });
  check('no se admiten contraseñas de menos de 8 caracteres', !weak.ok, String(weak.status));
  if (weak.data?.user?.id) users.push({ id: weak.data.user.id });

  const stolen = await call('/auth/v1/user', {
    token: b.token,
    method: 'PUT',
    body: { password: `${PASSWORD}x` },
  });
  // El CLI de Supabase (hasta 2.122) no admite `require_current_password` en local.
  if (stolen.ok && !process.env.STRICT) {
    console.warn('⚠ el servidor cambia la contraseña sin pedir la actual (falla con STRICT=1)');
  } else {
    check('cambiar la contraseña exige la actual', !stolen.ok, String(stolen.status));
  }
  const other = await signIn(b.email, stolen.ok ? `${PASSWORD}x` : PASSWORD);
  const changed = await call('/auth/v1/user', {
    token: other.token,
    method: 'PUT',
    body: { password: `${PASSWORD}y`, current_password: stolen.ok ? `${PASSWORD}x` : PASSWORD },
  });
  check('con la actual sí se cambia', changed.ok, JSON.stringify(changed.data));
  check('y cierra las demás sesiones', !(await refresh(b.refresh)).ok);
  await call('/auth/v1/logout?scope=global', { token: other.token, method: 'POST' });
  check('cerrar sesión invalida el token de renovación', !(await refresh(other.refresh)).ok);

  // Con un look y un viaje: sus claves foráneas llegaron a impedir la baja.
  const look = await call('/rest/v1/rpc/save_outfit', {
    token: a.token,
    method: 'POST',
    body: { name: 'Look', items: [{ garment_id: garment.id, z_index: 0 }], p_match_score: 90 },
  });
  check('A guarda un look', look.ok, JSON.stringify(look.data));
  const removed = await edge(a.token, 'delete-account');
  check('A elimina su cuenta', removed.ok, JSON.stringify(removed.data));
  const left = await call('/storage/v1/object/list/images', {
    token: service,
    method: 'POST',
    body: { prefix: `${a.id}/original`, limit: 10 },
  });
  check('y no quedan fotos suyas', left.ok && left.data.length === 0, JSON.stringify(left.data));
  check('ni prendas', nothing(await rest(service, `garment?id=eq.${garment.id}`)));
  check(
    'con el token de una cuenta borrada no se sube nada',
    !(await upload(a.token, `${a.id}/original/fantasma.jpg`, JPEG)).ok,
  );
} finally {
  for (const user of users) {
    for (const folder of ['original', 'processed']) {
      const prefix = `${user.id}/${folder}`;
      const { data } = await call('/storage/v1/object/list/images', {
        token: service,
        method: 'POST',
        body: { prefix, limit: 100 },
      });
      const prefixes = Array.isArray(data) ? data.map((file) => `${prefix}/${file.name}`) : [];
      if (prefixes.length > 0) {
        await call('/storage/v1/object/images', {
          token: service,
          method: 'DELETE',
          body: { prefixes },
        });
      }
    }
    await call(`/auth/v1/admin/users/${user.id}`, { token: service, method: 'DELETE' });
  }
}
console.log(failures === 0 ? '\nOK' : `\n${failures} fallos`);
process.exitCode = failures === 0 ? 0 : 1;
