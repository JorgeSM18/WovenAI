-- Aislamiento entre usuarios en todas las tablas, RPC y Storage (QA-001), y ciclo de
-- vida de prendas, looks y viajes (0017). Ejecutar: supabase test db
begin;
select no_plan();

insert into auth.users (id, email)
values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');

create function pg_temp.act_as(u text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-00000000000' || u, 'role', 'authenticated')::text, true);
$$;
-- Una prenda del usuario que llama, con ids previsibles por sufijo.
create function pg_temp.new_garment(suffix text) returns void language sql as $$
  insert into image_asset (id, user_id, storage_path, type, mime)
  values (('10000000-0000-0000-0000-0000000000' || suffix)::uuid, auth.uid(),
          'images/' || auth.uid() || '/original/' || suffix || '.jpg', 'original', 'image/jpeg');
  insert into garment (id, user_id, name, category_id, primary_color_id, original_image_id)
  select ('20000000-0000-0000-0000-0000000000' || suffix)::uuid, auth.uid(), 'Prenda ' || suffix,
         (select id from category limit 1), (select id from color limit 1),
         ('10000000-0000-0000-0000-0000000000' || suffix)::uuid;
$$;

-- --- Datos de A ---------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as('a');
select pg_temp.new_garment('a1');
select pg_temp.new_garment('a2');
select pg_temp.new_garment('a3');
select set_garment_fabrics('20000000-0000-0000-0000-0000000000a1',
                           array(select id from fabric order by name limit 2));
insert into style_preference (user_id, tag) values (auth.uid(), 'casual');
insert into trip (id, user_id, destination, start_date, end_date)
values ('30000000-0000-0000-0000-0000000000a1', auth.uid(), 'Lisboa', '2026-10-01', '2026-10-05');
insert into weather_snapshot (trip_id, date, temp_c)
values ('30000000-0000-0000-0000-0000000000a1', '2026-10-01', 20);
insert into ai_recommendation (user_id, type)
select auth.uid(), (enum_range(null::ai_reco_type))[1];
select save_collection('Básicos', array['20000000-0000-0000-0000-0000000000a1']::uuid[]);
select ok(take_ai_quota('process'), 'the first AI call is within the limit');
select lives_ok($$select apply_trip_plan('30000000-0000-0000-0000-0000000000a1',
  '[{"date":"2026-10-01","name":"Día 1","match_score":90,
     "items":[{"garment_id":"20000000-0000-0000-0000-0000000000a1","z_index":0}]},
    {"date":"2026-10-04","name":"Día 4","match_score":80,
     "items":[{"garment_id":"20000000-0000-0000-0000-0000000000a2","z_index":0}]}]')$$,
  'a trip plan is applied');

-- --- B no ve ni toca nada de A ---------------------------------------------------
select pg_temp.act_as('b');
select is_empty(format('select 1 from %I', t), 'B sees nothing in ' || t)
from unnest(array['image_asset', 'garment', 'garment_fabric', 'outfit', 'outfit_item', 'trip',
  'trip_day', 'trip_garment', 'weather_snapshot', 'collection', 'collection_item',
  'style_preference', 'ai_recommendation', 'ai_usage']) as t;
select results_eq('select count(*)::int from profile', array[1], 'B sees only their own profile');

select pg_temp.new_garment('b1');
insert into trip (id, user_id, destination, start_date, end_date)
values ('30000000-0000-0000-0000-0000000000b1', auth.uid(), 'Oslo', '2026-11-01', '2026-11-02');

select throws_ok($$insert into garment (user_id, name, category_id, primary_color_id)
  select '00000000-0000-0000-0000-00000000000a', 'x', (select id from category limit 1), (select id from color limit 1)$$,
  '42501', null, 'B cannot create a garment for A');
select throws_ok($$update garment set original_image_id = '10000000-0000-0000-0000-0000000000a1'
  where id = '20000000-0000-0000-0000-0000000000b1'$$,
  '42501', null, 'B cannot point a garment at A''s photo');
select throws_ok($$select save_outfit('x', '[{"garment_id":"20000000-0000-0000-0000-0000000000a1"}]')$$,
  null, null, 'B cannot build a look with A''s garment');
select throws_ok($$insert into trip_garment (trip_id, garment_id)
  values ('30000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-0000000000a1')$$,
  '42501', null, 'B cannot pack A''s garment');
select throws_ok($$select save_collection('x', array['20000000-0000-0000-0000-0000000000a1']::uuid[])$$,
  '42501', null, 'B cannot collect A''s garment');
select throws_ok($$select update_trip('30000000-0000-0000-0000-0000000000a1', 'x', '2026-10-01', '2026-10-02')$$,
  null, 'trip not found', 'B cannot change A''s trip');
select throws_ok($$select apply_trip_plan('30000000-0000-0000-0000-0000000000a1', '[]')$$,
  null, 'trip not found', 'B cannot plan A''s trip');
select is(delete_garment('20000000-0000-0000-0000-0000000000a3'), '{}'::uuid[], 'B cannot delete A''s garment');
select is_empty($$select * from similar_garments('20000000-0000-0000-0000-0000000000a1')$$,
  'B gets nothing similar to A''s garment');
select throws_ok($$insert into ai_usage (user_id, fn, hour) values (auth.uid(), 'process', now())$$,
  '42501', null, 'the usage counter cannot be written directly');
select throws_ok($$insert into storage.objects (bucket_id, name)
  values ('images', '00000000-0000-0000-0000-00000000000a/original/x.jpg')$$,
  '42501', null, 'B cannot upload to A''s folder');
select lives_ok($$insert into storage.objects (bucket_id, name)
  values ('images', '00000000-0000-0000-0000-00000000000b/original/x.jpg')$$,
  'B can upload to their own folder');

-- --- Ciclo de vida, como A ---------------------------------------------------------
select pg_temp.act_as('a');
select is_empty($$select 1 from storage.objects$$, 'A does not see B''s files');
select isnt_empty($$select 1 from garment where id = '20000000-0000-0000-0000-0000000000a3'$$,
  'A''s garment survived B''s attempt');

select is_empty('select orphan_images()', 'recent or used images are not orphans');
insert into image_asset (id, user_id, storage_path, type, created_at)
values ('10000000-0000-0000-0000-0000000000a9', auth.uid(),
        'images/' || auth.uid() || '/original/a9.jpg', 'original', now() - interval '2 days');
select results_eq('select orphan_images()', array['10000000-0000-0000-0000-0000000000a9']::uuid[],
  'an old unused image is an orphan');
select is(delete_garment('20000000-0000-0000-0000-0000000000a3'),
  array['10000000-0000-0000-0000-0000000000a3']::uuid[], 'an unused garment returns its images');
select is_empty($$select 1 from garment where id = '20000000-0000-0000-0000-0000000000a3'$$,
  'and is really deleted');
select is(delete_garment('20000000-0000-0000-0000-0000000000a1'), '{}'::uuid[],
  'a garment used by a look keeps its images');
select isnt((select deleted_at from garment where id = '20000000-0000-0000-0000-0000000000a1'), null,
  'and is archived');
select is_empty($$select 1 from collection_item$$, 'and leaves its collections');

select apply_trip_plan('30000000-0000-0000-0000-0000000000a1',
  '[{"date":"2026-10-04","name":"Otra","match_score":70,
     "items":[{"garment_id":"20000000-0000-0000-0000-0000000000a2","z_index":0}]}]');
select results_eq('select name from outfit', array['Otra'], 'a new plan replaces the previous looks');

select throws_ok($$select apply_trip_plan('30000000-0000-0000-0000-0000000000a1',
  '[{"date":"2026-10-02","name":"Bien","items":[{"garment_id":"20000000-0000-0000-0000-0000000000a2"}]},
    {"date":"2027-01-01","name":"Fuera","items":[{"garment_id":"20000000-0000-0000-0000-0000000000a2"}]}]')$$,
  null, null, 'a plan with a day outside the trip fails');
select results_eq('select name from outfit', array['Otra'], 'and changes nothing');

select lives_ok($$select update_outfit((select id from outfit), 'Mío',
  '[{"garment_id":"20000000-0000-0000-0000-0000000000a2","z_index":0,"rotation":0.5}]', 55)$$, 'a look is edited');
select results_eq('select name, match_score, auto_trip_id from outfit',
  $$values ('Mío'::text, 55, null::uuid)$$, 'and is no longer automatic');

select update_trip('30000000-0000-0000-0000-0000000000a1', 'Oporto', '2026-10-01', '2026-10-02');
select is_empty($$select 1 from trip_day where date > '2026-10-02'$$, 'days outside the new range are dropped');
select is_empty('select 1 from weather_snapshot', 'and the stored weather too');
select isnt_empty('select 1 from outfit', 'but the looks stay');

-- Límite horario de la IA: 120 llamadas.
select count(take_ai_quota('process')) from generate_series(1, 119);
select ok(not take_ai_quota('process'), 'the call over the hourly limit is rejected');
select ok(not take_ai_quota('nope'), 'an unknown function has no quota');

-- --- Endurecimiento (0018) -------------------------------------------------------
select ok(not take_ai_quota('upload') is null, 'uploads have a quota');
select throws_ok($$update profile set email = 'victima@test.local' where id = auth.uid()$$,
  '42501', null, 'the email in the profile is not editable');
select throws_ok('delete from profile where id = auth.uid()',
  '42501', null, 'nor can the profile be deleted on its own');
select lives_ok($$update profile set display_name = 'Ana', theme_pref = 'dark' where id = auth.uid()$$,
  'the preferences are');
select throws_ok($$insert into brand (name, is_global, user_id) values ('Falsa', true, auth.uid())$$,
  '42501', null, 'a user cannot publish a brand for everybody');
select throws_ok($$update trip set destination = repeat('x', 201)$$,
  '23514', null, 'text length is limited in the database');
select ok(can_upload(), 'an account can upload');
select throws_ok($$delete from garment where id = '20000000-0000-0000-0000-0000000000a2';
  set constraints all immediate$$, '23503', null, 'a garment in use cannot be deleted directly');
set constraints all deferred;
reset role;
select lives_ok($$delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
  set constraints all immediate$$, 'an account with looks and trips can be deleted');
select is_empty($$select 1 from garment where user_id = '00000000-0000-0000-0000-00000000000a'
  union all select 1 from outfit where user_id = '00000000-0000-0000-0000-00000000000a'
  union all select 1 from trip where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  'and nothing of it remains');
set local role authenticated;
select ok(not can_upload(), 'a deleted account cannot, even with a live token');
set local role anon;
select throws_ok('select orphan_images()', '42501', null, 'anon cannot call the functions');
reset role;

select * from finish();
rollback;
