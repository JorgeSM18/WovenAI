-- 0018 · Endurecimiento tras la auditoría de seguridad (T-1301). No borra datos.
-- Cada punto tiene su ataque en supabase/tests/security.e2e.mjs.

-- --- Perfil --------------------------------------------------------------------
-- `profile.email` es único y lo podía escribir su dueño: poniendo el correo de otra
-- persona impedía que esta se registrase (handle_new_user fallaba). Ahora el usuario
-- solo cambia sus preferencias; la fila la crea el alta y la borra la baja.
revoke insert, update, delete on profile from authenticated;
grant update (
  display_name, avatar_asset_id, has_completed_onboarding, view_density_pref,
  theme_pref, units_pref, language, home_city
) on profile to authenticated;

-- --- Marcas --------------------------------------------------------------------
-- Un usuario podía crear una marca global, visible para todos.
drop policy brand_write_own on brand;
create policy brand_write_own on brand
  using (user_id = auth.uid() and not is_global)
  with check (user_id = auth.uid() and not is_global);

-- --- Textos --------------------------------------------------------------------
-- La longitud solo la limitaba el formulario. NOT VALID: no revisa filas antiguas.
alter table profile add constraint profile_name_length
  check (char_length(display_name) <= 80) not valid;
alter table garment
  add constraint garment_name_length check (char_length(name) between 1 and 200) not valid,
  add constraint garment_style_length
    check (cardinality(style) <= 20 and char_length(array_to_string(style, '')) <= 1000) not valid;
alter table outfit
  add constraint outfit_name_length check (char_length(name) <= 200) not valid,
  add constraint outfit_occasion_length check (char_length(occasion) <= 200) not valid;
alter table trip
  add constraint trip_destination_length
    check (char_length(destination) between 1 and 200) not valid,
  add constraint trip_max_days check (end_date - start_date <= 366) not valid;
alter table trip_day add constraint trip_day_label_length
  check (char_length(label) <= 200) not valid;
alter table collection add constraint collection_name_length
  check (char_length(name) between 1 and 60) not valid;
alter table style_preference add constraint style_preference_tag_length
  check (char_length(tag) between 1 and 60) not valid;
alter table brand add constraint brand_name_length
  check (char_length(name) between 1 and 120) not valid;
alter table weather_snapshot add constraint weather_snapshot_length
  check (char_length(condition) <= 200 and char_length(location) <= 200) not valid;

-- --- Límites de uso ------------------------------------------------------------
-- Añade `weather` (la cuota gratuita de Open-Meteo es de toda la app) y `upload`.
create or replace function take_ai_quota(p_fn text) returns boolean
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
    when 'weather' then 60
    when 'upload' then 300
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

-- Subidas directas a Storage (sin pasar por sign-upload). Exige que la cuenta siga
-- existiendo: el token de acceso dura hasta una hora más que una cuenta borrada, y
-- lo que subiera ya no lo borraría nadie.
-- ponytail: tope por número de ficheros (≈3.300 prendas con foto, recorte y miniatura);
-- pasar a cuota por bytes si hay planes.
create function can_upload() returns boolean
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select exists (select 1 from public.profile p where p.id = auth.uid())
    and (
      select count(*) < 10000 and count(*) filter (where o.created_at > now() - interval '1 hour') < 1000
      from storage.objects o
      where o.bucket_id = 'images'
        and (storage.foldername(o.name))[1] = auth.uid()::text
    );
$$;

drop policy "images_insert_own" on storage.objects;
create policy "images_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (select public.can_upload())
  );

-- --- Funciones -------------------------------------------------------------------
-- Postgres da EXECUTE a todo el mundo por defecto. La RLS ya dejaba a un anónimo sin
-- datos; así ni siquiera puede llamarlas.
revoke execute on function
  assign_outfit_to_day(uuid, date, uuid),
  soft_delete_garment(uuid),
  search_garments(vector, int),
  delete_garment(uuid),
  orphan_images(),
  set_garment_fabrics(uuid, uuid[]),
  save_outfit(text, jsonb, int),
  update_outfit(uuid, text, jsonb, int),
  save_collection(text, uuid[], uuid, boolean),
  update_trip(uuid, text, date, date),
  apply_trip_plan(uuid, jsonb),
  similar_garments(uuid, int),
  can_upload()
from public, anon;
grant execute on function can_upload() to authenticated;

-- --- Baja de la cuenta -----------------------------------------------------------
-- Un look o la maleta de un viaje impedían borrar la cuenta: al borrarse en cascada,
-- la prenda caía antes que el look que la usa y la clave foránea fallaba (con las fotos
-- ya eliminadas). Comprobándola al final de la transacción, la baja funciona y borrar
-- una prenda en uso sigue sin ser posible.
alter table outfit_item alter constraint outfit_item_garment_id_fkey
  deferrable initially deferred;
alter table trip_garment alter constraint trip_garment_garment_id_fkey
  deferrable initially deferred;
