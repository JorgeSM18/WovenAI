-- Un fichero de Storage = una fila image_asset (migración 0016): registrar dos
-- veces la misma ruta falla, que es lo que hace idempotente el recorte de fondo.
-- Ejecutar: supabase test db
begin;
select plan(2);

insert into auth.users (id, email)
values ('00000000-0000-0000-0000-00000000000a', 'a@test.local');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select lives_ok(
  $$insert into image_asset (user_id, storage_path, type, mime)
    values ('00000000-0000-0000-0000-00000000000a',
            'images/00000000-0000-0000-0000-00000000000a/processed/x.png', 'processed', 'image/png')$$,
  'first row for a file is allowed'
);

select throws_ok(
  $$insert into image_asset (user_id, storage_path, type, mime)
    values ('00000000-0000-0000-0000-00000000000a',
            'images/00000000-0000-0000-0000-00000000000a/processed/x.png', 'processed', 'image/png')$$,
  '23505',
  null,
  'a second row for the same file is rejected'
);

select * from finish();
rollback;
