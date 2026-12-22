-- 0017 · Ciclo de vida completo (T-1300): editar/borrar sin huérfanos, atributos
-- nuevos, miniaturas, límites de subida e integridad entre usuarios.

-- --- Prendas -----------------------------------------------------------------
alter table garment
  add column pattern text check (
    pattern in ('solid', 'striped', 'checked', 'floral', 'graphic', 'dotted', 'animal', 'abstract')
  ),
  -- El usuario puede preferir la foto original al recorte (la original nunca se toca).
  add column show_original boolean not null default false;

create index garment_user_created_idx on garment (user_id, created_at desc, id desc)
  where deleted_at is null;

-- Vocabulario de materiales ampliado (los que distingue el clasificador).
insert into fabric (name)
values ('Knit'), ('Suede'), ('Synthetic'), ('Fleece'), ('Lace'), ('Straw')
on conflict (name) do nothing;

-- --- Imágenes ----------------------------------------------------------------
-- Miniatura derivada para listas; misma carpeta del usuario que storage_path.
alter table image_asset
  add column thumb_path text,
  add constraint image_asset_thumb_owner
    check (thumb_path is null or starts_with(thumb_path, 'images/' || user_id::text || '/'));

update storage.buckets
set file_size_limit = 20971520, -- 20 MB (PRD 3.2)
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'images';

-- --- Integridad entre usuarios (SEC-001) --------------------------------------
-- Las tablas puente solo comprobaban al padre: aceptaban ids de otro usuario.
-- RLS ya limita estas subconsultas a las filas del que llama.
drop policy outfit_item_rw on outfit_item;
create policy outfit_item_rw on outfit_item
  using (exists (select 1 from outfit o where o.id = outfit_id and o.user_id = auth.uid()))
  with check (
    exists (select 1 from outfit o where o.id = outfit_id and o.user_id = auth.uid())
    and exists (select 1 from garment g where g.id = garment_id and g.user_id = auth.uid())
  );

drop policy trip_garment_rw on trip_garment;
create policy trip_garment_rw on trip_garment
  using (exists (select 1 from trip t where t.id = trip_id and t.user_id = auth.uid()))
  with check (
    exists (select 1 from trip t where t.id = trip_id and t.user_id = auth.uid())
    and exists (select 1 from garment g where g.id = garment_id and g.user_id = auth.uid())
  );

drop policy collection_item_rw on collection_item;
create policy collection_item_rw on collection_item
  using (exists (select 1 from collection c where c.id = collection_id and c.user_id = auth.uid()))
  with check (
    exists (select 1 from collection c where c.id = collection_id and c.user_id = auth.uid())
    and exists (select 1 from garment g where g.id = garment_id and g.user_id = auth.uid())
  );

drop policy trip_day_rw on trip_day;
create policy trip_day_rw on trip_day
  using (exists (select 1 from trip t where t.id = trip_id and t.user_id = auth.uid()))
  with check (
    exists (select 1 from trip t where t.id = trip_id and t.user_id = auth.uid())
    and (
      outfit_id is null
      or exists (select 1 from outfit o where o.id = outfit_id and o.user_id = auth.uid())
    )
  );

-- Una prenda no puede apuntar a fotos de otro usuario.
drop policy garment_rw on garment;
create policy garment_rw on garment
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (original_image_id is null or exists (
      select 1 from image_asset a where a.id = original_image_id and a.user_id = auth.uid()))
    and (processed_image_id is null or exists (
      select 1 from image_asset a where a.id = processed_image_id and a.user_id = auth.uid()))
  );

-- --- Perfil ------------------------------------------------------------------
alter table profile
  -- Ciudad para el clima de "El look de hoy" (la escribe el usuario; sin GPS).
  add column home_city text check (char_length(home_city) between 1 and 80);

-- --- Looks y viajes ----------------------------------------------------------
-- Looks creados por la maleta automática de un viaje: al volver a generarla se
-- sustituyen. Si el usuario edita uno, deja de ser automático (queda a null).
alter table outfit
  add column auto_trip_id uuid references trip (id) on delete set null;
create index outfit_auto_trip_idx on outfit (auto_trip_id) where auto_trip_id is not null;

-- Borra una prenda. Si ningún look ni viaje la usa, se elimina del todo y se
-- devuelven los ids de sus fotos para que el cliente las borre de Storage; si se
-- usa, se archiva (los looks la siguen mostrando) y no se devuelve nada.
create function delete_garment(g uuid) returns uuid[]
  language plpgsql
  security invoker
  set search_path = ''
as $$
declare
  images uuid[];
begin
  if exists (select 1 from public.outfit_item i where i.garment_id = g)
     or exists (select 1 from public.trip_garment t where t.garment_id = g) then
    update public.garment set deleted_at = now(), status = 'archived'
    where id = g and user_id = auth.uid();
    delete from public.collection_item where garment_id = g;
    return '{}';
  end if;
  delete from public.garment
  where id = g and user_id = auth.uid()
  returning array_remove(array[original_image_id, processed_image_id], null) into images;
  return coalesce(images, '{}');
end $$;

-- Imágenes del usuario que ya nada usa (un borrador cerrado a medias, un borrado que
-- falló): el cliente las elimina de Storage y de la tabla. Un día de margen para no
-- tocar lo que se está subiendo ahora.
create function orphan_images() returns setof uuid
  language sql
  stable
  security invoker
  set search_path = ''
as $$
  select a.id
  from public.image_asset a
  where a.user_id = auth.uid()
    and a.created_at < now() - interval '1 day'
    and not exists (
      select 1 from public.garment g where a.id in (g.original_image_id, g.processed_image_id))
    and not exists (select 1 from public.profile p where p.avatar_asset_id = a.id)
    and not exists (select 1 from public.outfit o where o.cover_image_id = a.id)
  limit 100;
$$;

-- Materiales de una prenda, reemplazados de una vez.
create function set_garment_fabrics(g uuid, fabrics uuid[]) returns void
  language sql
  security invoker
  set search_path = ''
as $$
  delete from public.garment_fabric where garment_id = g and fabric_id <> all (fabrics);
  insert into public.garment_fabric (garment_id, fabric_id)
  select g, unnest(fabrics)
  on conflict do nothing;
$$;

-- save_outfit (0011) guarda ahora también la puntuación. Las llamadas con dos
-- argumentos siguen funcionando.
drop function save_outfit(text, jsonb);
create function save_outfit(name text, items jsonb, p_match_score int default null) returns uuid
  language plpgsql
  security invoker
  set search_path = ''
as $$
declare
  new_outfit_id uuid;
  referenced int;
  owned int;
begin
  if items is null or jsonb_array_length(items) < 1 then
    raise exception 'an outfit needs at least one item';
  end if;

  select count(distinct (elem->>'garment_id')::uuid) into referenced
  from jsonb_array_elements(items) as elem;

  -- RLS scopes this select to the caller's garments.
  select count(distinct g.id) into owned
  from public.garment g
  where g.id in (select (elem->>'garment_id')::uuid from jsonb_array_elements(items) as elem);

  if owned <> referenced then
    raise exception 'all garments must belong to the caller';
  end if;

  insert into public.outfit (user_id, name, match_score)
  values (auth.uid(), name, p_match_score)
  returning id into new_outfit_id;

  insert into public.outfit_item (outfit_id, garment_id, pos_x, pos_y, z_index, rotation, scale)
  select new_outfit_id,
         (elem->>'garment_id')::uuid,
         coalesce((elem->>'pos_x')::numeric, 0),
         coalesce((elem->>'pos_y')::numeric, 0),
         coalesce((elem->>'z_index')::int, 0),
         coalesce((elem->>'rotation')::numeric, 0),
         coalesce((elem->>'scale')::numeric, 1)
  from jsonb_array_elements(items) as elem;

  return new_outfit_id;
end $$;

-- Reemplaza nombre, puntuación y prendas de un look en una sola transacción.
create function update_outfit(
  p_outfit uuid,
  p_name text,
  p_items jsonb,
  p_match_score int default null
) returns void
  language plpgsql
  security invoker
  set search_path = ''
as $$
begin
  if p_items is null or jsonb_array_length(p_items) < 1 then
    raise exception 'an outfit needs at least one item';
  end if;
  update public.outfit
  set name = p_name, match_score = p_match_score, auto_trip_id = null
  where id = p_outfit and user_id = auth.uid();
  if not found then
    raise exception 'outfit not found';
  end if;
  delete from public.outfit_item where outfit_id = p_outfit;
  -- La política de outfit_item rechaza prendas ajenas.
  insert into public.outfit_item (outfit_id, garment_id, pos_x, pos_y, z_index, rotation, scale)
  select p_outfit,
         (elem->>'garment_id')::uuid,
         coalesce((elem->>'pos_x')::numeric, 0),
         coalesce((elem->>'pos_y')::numeric, 0),
         coalesce((elem->>'z_index')::int, 0),
         coalesce((elem->>'rotation')::numeric, 0),
         coalesce((elem->>'scale')::numeric, 1)
  from jsonb_array_elements(p_items) as elem;
end $$;

-- Crea una colección (p_id null) o la renombra y reemplaza sus prendas.
create function save_collection(
  p_name text,
  p_garments uuid[],
  p_id uuid default null,
  p_suggested boolean default false
) returns uuid
  language plpgsql
  security invoker
  set search_path = ''
as $$
declare
  c uuid;
begin
  if char_length(trim(p_name)) not between 1 and 60 then
    raise exception 'invalid collection name';
  end if;
  if p_id is null then
    insert into public.collection (user_id, name, is_ai_generated)
    values (auth.uid(), trim(p_name), p_suggested)
    returning id into c;
  else
    update public.collection set name = trim(p_name)
    where id = p_id and user_id = auth.uid()
    returning id into c;
    if c is null then
      raise exception 'collection not found';
    end if;
    delete from public.collection_item where collection_id = c;
  end if;
  insert into public.collection_item (collection_id, garment_id)
  select distinct c, unnest(p_garments);
  return c;
end $$;

-- Cambia destino y fechas. Los días que quedan fuera del rango se quitan (sus
-- looks siguen en "Tus looks") y el clima guardado se vuelve a pedir.
create function update_trip(p_trip uuid, p_destination text, p_start date, p_end date)
  returns void
  language plpgsql
  security invoker
  set search_path = ''
as $$
begin
  delete from public.weather_snapshot where trip_id = p_trip;
  delete from public.trip_day where trip_id = p_trip and (date < p_start or date > p_end);
  update public.trip
  set destination = p_destination, start_date = p_start, end_date = p_end
  where id = p_trip and user_id = auth.uid();
  if not found then
    raise exception 'trip not found';
  end if;
end $$;

-- Aplica la maleta propuesta de una vez: o todo o nada, y sin duplicar los looks
-- de una propuesta anterior del mismo viaje.
-- p_days: [{date, name, match_score, items: [{garment_id, pos_x, pos_y, z_index, rotation, scale}]}]
create function apply_trip_plan(p_trip uuid, p_days jsonb) returns void
  language plpgsql
  security invoker
  set search_path = ''
as $$
declare
  d jsonb;
  new_outfit uuid;
begin
  if not exists (select 1 from public.trip t where t.id = p_trip and t.user_id = auth.uid()) then
    raise exception 'trip not found';
  end if;
  delete from public.outfit where auto_trip_id = p_trip and user_id = auth.uid();
  for d in select * from jsonb_array_elements(p_days) loop
    new_outfit := public.save_outfit(d->>'name', d->'items', (d->>'match_score')::int);
    update public.outfit set auto_trip_id = p_trip where id = new_outfit;
    perform public.assign_outfit_to_day(p_trip, (d->>'date')::date, new_outfit);
    insert into public.trip_garment (trip_id, garment_id)
    select distinct p_trip, (elem->>'garment_id')::uuid
    from jsonb_array_elements(d->'items') as elem
    on conflict do nothing;
  end loop;
end $$;

-- --- Búsqueda ----------------------------------------------------------------
-- Prendas parecidas a una dada, por su imagen (mismo embedding que la búsqueda).
create function similar_garments(g uuid, match_count int default 6)
  returns table (id uuid, similarity real)
  language sql
  stable
  security invoker
  set search_path = public, extensions
as $$
  select o.id, (1 - (o.embedding <=> s.embedding))::real as similarity
  from public.garment s
  join public.garment o on o.id <> s.id and o.embedding is not null and o.deleted_at is null
  where s.id = g and s.embedding is not null
  order by o.embedding <=> s.embedding
  limit least(match_count, 50);
$$;

-- --- Límite de uso de la IA (AI-003) -------------------------------------------
create table ai_usage (
  user_id uuid not null references profile (id) on delete cascade,
  fn text not null,
  hour timestamptz not null,
  calls int not null default 0,
  primary key (user_id, fn, hour)
);
alter table ai_usage enable row level security;
-- Solo lectura para su dueño: se escribe únicamente desde take_ai_quota.
create policy ai_usage_read on ai_usage for select using (user_id = auth.uid());
grant select on ai_usage to authenticated;

-- Cuenta una llamada del usuario a `p_fn` en la hora actual y dice si aún cabe.
-- El límite lo fija aquí el servidor, no quien llama.
create function take_ai_quota(p_fn text) returns boolean
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  used int;
  max_calls int := case p_fn
    when 'process' then 120
    when 'analyze' then 120
    when 'search' then 300
  end;
begin
  if auth.uid() is null or max_calls is null then
    return false;
  end if;
  insert into public.ai_usage as u (user_id, fn, hour, calls)
  values (auth.uid(), p_fn, date_trunc('hour', now()), 1)
  on conflict (user_id, fn, hour) do update set calls = u.calls + 1
  returning calls into used;
  delete from public.ai_usage where user_id = auth.uid() and hour < now() - interval '7 days';
  return used <= max_calls;
end $$;

revoke execute on function take_ai_quota(text) from public, anon;
grant execute on function
  delete_garment(uuid),
  orphan_images(),
  set_garment_fabrics(uuid, uuid[]),
  save_outfit(text, jsonb, int),
  update_outfit(uuid, text, jsonb, int),
  save_collection(text, uuid[], uuid, boolean),
  update_trip(uuid, text, date, date),
  apply_trip_plan(uuid, jsonb),
  similar_garments(uuid, int),
  take_ai_quota(text)
to authenticated;
