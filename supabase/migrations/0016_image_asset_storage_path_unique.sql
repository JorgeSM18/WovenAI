-- T-0902 · Un fichero de Storage = una fila image_asset.
-- El recorte de una foto vive en una ruta determinista
-- (`images/<user>/processed/<id de la original>.png`), así que reintentar el
-- recorte reutiliza la misma fila. Este índice lo garantiza también ante
-- peticiones concurrentes (la segunda inserción falla y la Edge Function
-- devuelve la fila ganadora) y evita referencias duplicadas a un mismo fichero.

create unique index image_asset_storage_path_key on image_asset (storage_path);
