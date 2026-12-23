# Woven — Auditoría funcional y roadmap hacia la beta

> Fecha: 2026-10-22 · Rama auditada: `feat/T-0004-web-base` @ `1fee2b6` (árbol limpio)
> Alcance: solo análisis. No se ha modificado código, docs, configuración ni BD.

**Cómo se ha verificado**
- Leídos: `CLAUDE.md`, `docs/PRD/*`, `docs/ARCHITECTURE/*` (incl. ADR-001…016), `docs/DELIVERY/*` (plan, backlog, release), `README.md`, `supabase/**` (15 migraciones, 9 Edge Functions, 1 test pgTAP), `packages/{core,data,api,store,ui,analytics,config}`, `apps/mobile` (20 rutas) y `apps/web` (13 rutas), CI (`.github/workflows`).
- Ejecutado: `pnpm lint` ✅ · `pnpm typecheck` ✅ · `pnpm test` ✅ (80 tests en 6 paquetes: core 36, api 19, data 13, store 7, config 3, analytics 2). Lint y typecheck salieron de la caché de Turbo (mismo árbol).
- **No ejecutado:** la app Expo (no hay dispositivo/emulador en este entorno), las Edge Functions (Deno) ni la BD local de Woven (los contenedores Docker activos son de otro proyecto, y arrancarla aplicaría migraciones, cosa que pediste no hacer). Por eso **ningún flujo se marca "Completa"**: lo que tiene el código entero sin fallos visibles aparece como **"No verificada (código completo)"**.

> **Actualización 2026-12-23 (T-1301).** Auditoría de seguridad, privacidad y web en
> [`docs/SECURITY`](../SECURITY/01-auditoria.md). Corrige dos fallos de la versión anterior: eliminar la cuenta
> fallaba si había looks (ACC-001) y la web de producción salía en blanco. OPS-002 incluye ahora la migración `0018`.

> **Actualización 2026-12-22 (rama `feat/T-1300-beta-completa`). Estado vigente.** Probado en local con
> Supabase, Edge Functions y el servicio de visión reales, y la web en navegador. **La app móvil compila,
> pero no se ha ejecutado en ningún dispositivo.** Nada de esto está desplegado en el proyecto hosted.
>
> | Estado | IDs |
> |---|---|
> | Cerrado y probado en web | WARD-001, WARD-002, WARD-005, WARD-006, WARD-009, ACC-001, HOME-001, HOME-002, OUTFIT-001, OUTFIT-002, OUTFIT-003, TRIP-001, TRIP-002, TRIP-003, TRIP-005, PROF-001, ONB-001, AUTH-001, AUTH-002, STUDIO-001, STUDIO-002, CAP-004, CAP-005, CAP-007, IMG-001 |
> | Cerrado en código, sin prueba propia en pantalla | CAP-001, CAP-002, CAP-003, WARD-004, WARD-007, TRIP-004, TRIP-006, PROF-002, OUTFIT-004, IMG-002, IMG-003, AUTH-004, REL-002 (permisos) |
> | Cerrado (seguridad y calidad) | QA-001 (48 comprobaciones, ahora en CI), SEC-001, AI-001, AI-003, DOC-001 |
> | Sin efecto | AI-002 y D3: ya no se usa Gemini ni ninguna IA externa |
> | Parcial | A11Y-001 (axe sin fallos A/AA en la web, claro y oscuro; falta TalkBack/VoiceOver), OFF-001 (fotos y borradores persisten; no hay caché de consultas sin red), OPS-001 (servicio listo; alojamiento definitivo pendiente, D5), REL-001 (versión 0.1.0; falta el build) |
> | Pendiente | LEGAL-001, AUTH-003, OPS-002, OPS-003, OPS-004, REL-003, QA-002, QA-003, QA-004, CAP-006 |
> | Fuera (`PD`) | TRIP-007, DATA-001, NOTIF-001, SHARE-001, PREM-001, ANL-001, AGENDA-001, I18N-001 |
>
> **Orden para la beta privada:** OPS-002 (migración `0017`, funciones, `VISION_URL`) → OPS-001/D5 → REL-001 →
> QA-002 en un Android real → OPS-003 y OPS-004. **Para la pública, además:** LEGAL-001, AUTH-003, REL-003 y
> el plan de Open-Meteo si hay uso comercial (ADR-016).

> **Actualización 2026-11-11 (rama `fix/T-0902-recorte-fondo`).** Cerrado en código y probado en local
> (Supabase + rembg en Docker, `supabase/tests/remove-background.e2e.mjs` y la web en navegador):
>
> - **OPS-001 (provisional):** el servicio rembg existe en `services/rembg` (modelo `isnet-general-use`) y
>   el proyecto hosted lo usa desde 2026-11-12, servido desde el portátil vía Tailscale Funnel. Depende de
>   que el portátil esté encendido; el alojamiento definitivo sigue pendiente (`D5`).
> - **Recorte roto aunque rembg respondiera:** `remove-background` guardaba con `service_role`, que no
>   tiene GRANT sobre `image_asset` → `record_failed` + PNG huérfano. Ahora opera como el usuario (RLS),
>   es idempotente (migración `0016`) y valida la salida del modelo.
> - **CAP-002:** la cola de recortes es la BD (`usePendingCutouts`); sobrevive a cerrar la app o recargar.
> - **ACC-001:** el borrado de cuenta vacía Storage paginando y no borra la cuenta si la purga falla.
> - **AI-001:** `classify-garment` solo acepta `image_asset.type = 'processed'`.
> - **IMG-003 (parcial):** al abandonar el alta se borran la foto y su recorte; falta el barrido en
>   servidor para cierres de pestaña o de la app.
>
> El resto del documento describe el estado previo a estos cambios.

---

## 1. Resumen ejecutivo

**Estado real.** Woven tiene más hecho de lo que dice su propio README y menos de lo que promete el PRD. El bucle principal existe en móvil y en web: registro → captura/importación → formulario con IA → inventario → look con opinión de IA → viaje con clima y maleta IA → perfil con tema y borrado de cuenta. La arquitectura está sana (RLS en todas las tablas, bucket privado, IA solo en Edge, límites por lint) y CI está en verde.

Lo que falla no es lo visible, sino **el ciclo de vida de los datos y la operación**:
- Hay entidades que se pueden **crear pero no editar ni borrar**: prendas (no se editan), looks (ni se editan ni se borran) y viajes (ni se editan ni se borran).
- **Tope de 100 prendas** en todas las listas: a partir de la 101 desaparecen del inventario, del Studio y de la maleta.
- El **modo sin conexión** que anuncian la UI y el README **no funciona** y puede dejar prendas sin foto.
- El **borrado de cuenta no borra todas las fotos**.
- No hay **monitorización de errores**, ni **límite de coste de la IA**, ni **tests de aislamiento entre usuarios**, ni **despliegue documentado** del servicio de recorte (rembg), del que depende **toda** la clasificación con IA.

**Tareas detectadas** (66 filas, sin contar lo ya hecho):

| Prioridad | Nº |
|---|---|
| P0 — Bloqueante | 6 |
| P1 — Imprescindible beta | 18 |
| P2 — Importante | 19 |
| P3 — Posterior | 15 |
| P4 — Idea futura (casi todo `PD`) | 8 |

**Principales bloqueantes (P0)**
1. `WARD-001` Tope fijo de 100 prendas: la prenda 101 y siguientes no se ven en inventario, Studio, maleta ni planificador.
2. `CAP-001` La captura sin conexión promete subir la foto después, pero guardar falla sin red, y la cola vive solo en memoria (cerrar la app = prenda sin foto para siempre).
3. `ACC-001` "Eliminar cuenta" promete borrar todas las fotos, pero solo lista 100 ficheros por carpeta e ignora los errores.
4. `QA-001` Falta probar el aislamiento RLS entre usuarios en 14 de 15 tablas, en Storage y en las RPC. El único test pgTAP cubre `image_asset.storage_path`, y CI no lo ejecuta.
5. `LEGAL-001` No hay política de privacidad, términos ni aviso de tratamiento de imágenes con IA. Sin ellos no hay beta pública ni ficha en tiendas.
6. `AI-002` Las fotos de prendas van a Gemini. ADR-016 exige facturación activa o Vertex antes del lanzamiento público (el plan gratuito puede usar el contenido).

**Qué impide hoy llamarlo "beta".** Para una **beta privada** (personas de confianza, Android) faltan los P0 técnicos (1–4), algunos P1 de ciclo de vida (editar prenda, borrar look o viaje, cerrar sesión limpiamente), el despliegue de rembg y algo de monitorización. Para una **beta pública** hay que sumar lo legal, la facturación de la IA, recuperar contraseña, verificar el email, límites de coste y una auditoría de accesibilidad.

**Percepción frente a realidad.** La UI está pulida y es coherente; casi no hay pantallas falsas. Los únicos huecos visibles son "El look de hoy — Próximamente", dos ajustes "Próximamente" y una pantalla de onboarding placeholder a la que no se llega desde ningún sitio. La distancia está en otra parte:
- (a) operaciones que la UI sugiere y no existen (editar o borrar);
- (b) promesas del README que el código no cumple: lienzo con arrastrar, escalar y rotar; funcionamiento sin conexión; tests pgTAP de aislamiento;
- (c) funciones de IA que dependen de servicios autoalojados (rembg, Nomic) que no están en el repo ni tienen despliegue documentado.

---

## 2. Inventario completo

### 2.1 Lo que ya existe (base sobre la que construir)

| ID | Área | Funcionalidad | Estado | Evidencia |
|---|---|---|---|---|
| OK-01 | Auth | Registro e inicio de sesión con email y contraseña (stub de `PD-01`), puerta de sesión en móvil y web | No verificada (código completo) | `apps/mobile/app/login.tsx`, `apps/mobile/app/index.tsx:14`, `apps/web/src/routes/AppLayout.tsx`, `packages/api/src/auth.test.ts` (7 tests) |
| OK-02 | Captura | Cámara con estados de permiso (pedir / abrir ajustes), repetir foto | No verificada | `apps/mobile/app/capture.tsx:46-75` |
| OK-03 | Captura | Redimensionado a ≤2048 px, JPEG 0,8 y EXIF eliminado (móvil y web) | No verificada | `apps/mobile/src/features/capture/processImage.ts`, `apps/web/src/features/pickImage.ts` |
| OK-04 | Captura | Subida firmada a la carpeta del usuario + fila `image_asset` | No verificada | `supabase/functions/sign-upload/index.ts`, `packages/data/src/image/uploadImage.test.ts` |
| OK-05 | Captura | Importación múltiple desde galería con revisión una a una | Parcial (ver CAP-003) | `capture.tsx:139-174`, `garment-review.tsx:63-69` |
| OK-06 | Captura | Formulario: nombre, categoría, color y temporada; guardar exige nombre, categoría y color | No verificada | `packages/data/src/garment/useGarmentDraft.ts:31` |
| OK-07 | IA | "Sugerir con IA": recorte (rembg) y luego clasificación (Gemini) de la imagen recortada, con fallback manual | No verificada (necesita `REMBG_URL` + `GEMINI_KEY`) | `useGarmentDraft.ts:43-75`, `supabase/functions/classify-garment` |
| OK-08 | IA | Recorte asíncrono tras guardar (cola + drenado) | Parcial (ver CAP-002) | `apps/mobile/src/providers/BackgroundRemovalDrain.tsx` |
| OK-09 | Inventario | Lista virtualizada (FlashList), búsqueda local por nombre o categoría, vistas Editorial/Compacto, estados de carga, vacío, error y sin resultados | Parcial (ver WARD-001) | `apps/mobile/app/(tabs)/inventory.tsx` |
| OK-10 | Inventario | Detalle: favorito optimista con rollback, "marcar como usada", eliminar (borrado lógico) con confirmación | No verificada | `garment/[id].tsx`, `useGarmentActions.ts` |
| OK-11 | Looks | Crear look eligiendo prendas, con puntuación, veredicto, sugerencias y conflictos de IA en vivo (con debounce y caché) | No verificada | `studio.tsx`, `useStudioActions.ts`, `supabase/functions/recommend-outfit` |
| OK-12 | Looks | Lista y detalle de looks (lienzo de solo lectura) | No verificada | `(tabs)/outfits.tsx`, `outfit/[id].tsx`, `OutfitCanvas.tsx` |
| OK-13 | Viajes | Crear viaje (destino y fechas validadas en cliente y BD), lista y detalle | No verificada | `core/src/trip.ts:26`, `0006_trip.sql` (check) |
| OK-14 | Viajes | Maleta: añadir y quitar prendas; asignar un look por día (RPC) | No verificada | `trip/[id].tsx`, `0012_assign_outfit_to_day.sql` |
| OK-15 | Viajes | Clima por día con Open-Meteo, caché de 3 h y degradación | No verificada | `supabase/functions/get-weather` |
| OK-16 | Viajes | "Maleta con IA": propuesta de un look por día; aplicar o descartar | Parcial (ver TRIP-005) | `supabase/functions/plan-trip`, `useTripPlanner.ts` |
| OK-17 | Home | Saludo, contador de prendas y carrusel de prendas olvidadas | Rota (ver HOME-001) | `(tabs)/home.tsx` |
| OK-18 | Perfil | Avatar, nombre de usuario, cambio de contraseña, tema claro/oscuro/sistema persistido (local + perfil), unidades | No verificada | `(tabs)/profile.tsx`, `settings.tsx`, `edit-profile.tsx` |
| OK-19 | Perfil | Borrado de cuenta (Auth + cascada + Storage) | Rota (ver ACC-001) | `supabase/functions/delete-account` |
| OK-20 | Web | Paridad con móvil en inventario, prenda nueva (selector de archivos), detalle, looks, Studio, viajes, perfil y calendario propio | No verificada | `apps/web/src/routes/*` |
| OK-21 | Seguridad | RLS en las 19 tablas + GRANTs, bucket privado, políticas por carpeta, path-owner (0015), funciones con `search_path` fijo | Implementada; aislamiento sin probar (QA-001) | `0008_rls.sql`, `0010_storage.sql`, `0015_*.sql` |
| OK-22 | Calidad | CI: format, lint (con boundaries), typecheck, test y build; control de deriva de tipos de BD | Completa (ejecutado) | `.github/workflows/ci.yml:42`, `db-types.yml` |

### 2.2 Tareas pendientes, rotas o por verificar

Estimación: XS (<½ día) · S (½–1 día) · M (2–3 días) · L (1 semana) · XL (>1 semana).

| ID | Área | Funcionalidad o tarea | Estado | Prioridad | Evidencia | Dependencias |
|---|---|---|---|---|---|---|
| WARD-001 | Inventario | Quitar el tope de 100: paginación keyset en el inventario y búsqueda o selección sobre **todas** las prendas en Studio, maleta y planificador. El contador del inventario debe coincidir con el de Home | Rota | **P0** | `packages/data/src/garment/garmentRepository.ts:35` (`.limit(100)`); `inventory.tsx:55` cuenta `items.length` frente a `countGarments` exacto en Home; Studio, `trip/[id].tsx` y `useTripPlanner.ts` usan `useGarments` | — |
| CAP-001 | Captura | Ruta sin conexión coherente: hoy dice "se subirá automáticamente", pero `createGarment` necesita red y la cola de subidas está solo en memoria | Rota | **P0** | `garment-review.tsx:41,50-61,105`; `capture.tsx:118-130`; `packages/store/src/captureQueue.ts:25,43` ("Session-scoped") | — (la versión completa es OFF-001) |
| ACC-001 | Cuenta | Borrar **todas** las fotos al eliminar la cuenta (paginar `list`, recorrer subcarpetas, no ignorar errores, reintento o registro) | Rota | **P0** | `supabase/functions/delete-account/index.ts:28,31` (`list` sin `limit` → 100 por defecto); el `catch` vacío ignora los fallos; el texto de `DeleteAccountPanel.tsx:33` promete "para siempre" | — |
| QA-001 | Seguridad | Tests pgTAP de aislamiento A↔B en todas las tablas, Storage y RPC (`save_outfit`, `assign_outfit_to_day`, `search_garments`, `soft_delete_garment`), ejecutados en CI | No verificada | **P0** | Solo existe `supabase/tests/image_asset_path_owner.test.sql`; CI no ejecuta `supabase test db`; T-0307 está en el backlog | — |
| LEGAL-001 | Lanzamiento | Política de privacidad, términos y aviso o consentimiento del tratamiento de fotos con IA, accesibles desde el alta y el perfil | Pendiente | **P0** | No existe ningún documento ni enlace; PRD §12.4 lo deja `PD`; requisito de tienda en DELIVERY/05 §5.2 | Decisión D2 |
| AI-002 | IA / privacidad | Facturación activa o Vertex en Gemini antes de la beta pública, o desactivar la clasificación por imagen | Pendiente (decisión) | **P0** | ADR-016 ("en lanzamiento público, billing activo / Vertex") | Decisión D3 |
| AUTH-001 | Cuenta | Cerrar sesión limpia la caché de TanStack y las stores de Zustand (Studio, importación, subidas, recorte) | Rota | P1 | `(tabs)/profile.tsx:123` y `ProfilePage.tsx:113` solo llaman a `signOut`; `queryClient` es global en `AppProviders.tsx`; stores en `captureQueue.ts` y `studioDraft.ts:44`. En un dispositivo compartido, el usuario B ve el borrador de A | — |
| HOME-001 | Home | "Prendas olvidadas" incluye prendas nunca usadas recién creadas; hay que usar `coalesce(last_worn_at, created_at) < hoy-60d` | Rota | P1 | `garmentRepository.ts:119` (`last_worn_at.is.null`) | — |
| WARD-002 | Inventario | Editar prenda (nombre, categoría, color, temporada) desde el detalle | Pendiente | P1 | No hay `updateGarment` en `packages/data`; `GarmentDetailView` sin acción de editar | — |
| OUTFIT-001 | Looks | Eliminar look (con confirmación; los días de viaje quedan sin look por `on delete set null`) | Pendiente | P1 | `outfitRepository.ts` solo lista, lee y crea; FK `trip_day.outfit_id … on delete set null` (0006) | — |
| TRIP-001 | Viajes | Eliminar viaje (cascada a días, maleta y clima) | Pendiente | P1 | `tripRepository.ts` sin borrado; cascadas ya definidas en 0006 | — |
| AUTH-002 | Cuenta | Recuperar contraseña (email + pantalla para fijar la nueva, móvil y web) | Pendiente | P1 | `AuthForm.tsx` solo tiene entrar y crear cuenta | AUTH-003 |
| AUTH-003 | Cuenta | Política de alta en el proyecto hosted: email verificado, `site_url` y URLs de redirección, alta abierta o por invitación | No verificada | P1 | `supabase/config.toml:176,221,226` (local: `enable_confirmations=false`); el hosted no es visible desde el repo | Decisión D4 |
| AI-001 | IA / privacidad | `classify-garment` debe aceptar solo `image_asset.type = 'processed'` (hoy lo garantiza el cliente, no el servidor) | Parcial | P1 | `classify-garment/index.ts:78`; regla "firme" de ADR-016 | — |
| AI-003 | IA / coste | Límite de llamadas por usuario y ventana en las funciones de IA + alerta de coste o cuota | Pendiente | P1 | Ninguna función limita; solo `console.log(usageMetadata)`; T-0910 en el backlog | OPS-003 |
| OPS-001 | Infra | Servicio rembg desplegado y accesible desde Supabase Edge (+ health check). Sin él no hay recorte **ni** clasificación (`suggest` aborta si falla el recorte) | Pendiente / No verificada | P1 | `remove-background/index.ts:41`; `useGarmentDraft.ts:48,66-71`; no hay Dockerfile ni guía en el repo | Decisión D5 |
| OPS-002 | Infra | Verificar el entorno hosted: migraciones 0001–0015, las 9 funciones desplegadas, secretos, bucket privado y datos de referencia | No verificada | P1 | `supabase/.temp/linked-project.json` existe; el estado remoto no se puede ver | — |
| OPS-003 | Observabilidad | Informe de errores (Sentry, plan gratuito) en móvil, web y Edge; `ErrorBoundary` lo usa | Pendiente | P1 | `packages/analytics/src/createTelemetry.ts:14` siempre devuelve noop; `ErrorBoundary.tsx:20` tiene un TODO | — |
| OPS-004 | Infra | Copias de seguridad de Postgres y Storage + restauración ensayada | Pendiente | P1 | No hay nada en el repo; DELIVERY/05 exige "rollback ensayado" | Decisión D6 |
| REL-001 | Lanzamiento | Build Android de beta (EAS `preview` o pista interna), versión ≠ 0.0.0, canal de actualizaciones | Parcial | P1 | `apps/mobile/eas.json` existe; `app.json:6` tiene `"version": "0.0.0"` | OPS-002 |
| REL-002 | Lanzamiento | iOS: textos de permiso de fotos (plugin `expo-image-picker`) y prueba en dispositivo | No verificada | P1 si hay iOS | `app.json` plugins: solo `expo-camera`; el README dice "MVP funcional en móvil (Android)" | Decisión D1 |
| REL-003 | Lanzamiento | Despliegue de la web (hosting SPA con fallback, variables, URL en Auth) | Pendiente | P1 si hay web | No hay configuración de hosting ni pipeline de despliegue | Decisión D1, AUTH-003 |
| A11Y-001 | Accesibilidad | Auditoría WCAG 2.2 AA: axe en web + TalkBack/VoiceOver en los flujos principales | No verificada | P1 | `@storybook/addon-a11y` instalado pero no se ejecuta en CI; no hay informe | — |
| QA-002 | Calidad | Smoke test manual guionizado en dispositivo real y web (alta → prenda → look → viaje → borrar cuenta) | No verificada | P1 | No hay E2E (T-1205; ADR-011 sigue abierto) | OPS-001, OPS-002 |
| CAP-002 | Captura | Recorte recuperable: al arrancar, reencolar las prendas con original y sin `processed_image_id` (la cola en memoria se pierde al cerrar la app) | Parcial | P2 | `captureQueue.ts:62`; `BackgroundRemovalDrain.tsx` | OPS-001 |
| CAP-003 | Captura | Importación robusta: límite de fotos, error por foto sin abortar el lote, progreso; hoy sube todo antes de revisar y un fallo pierde el lote | Parcial | P2 | `capture.tsx:149-170` | — |
| CAP-007 | Captura / seguridad | Validación en servidor de las subidas: `file_size_limit` y `allowed_mime_types` en el bucket `images` (migración nueva); en web, tope de tamaño antes de decodificar | Parcial | P2 | `0010_storage.sql` crea el bucket sin límites; `config.toml:118` global de 50 MiB | — |
| IMG-001 | Imágenes | Miniaturas derivadas para las listas (hoy se firma la imagen completa por tarjeta) | Pendiente | P2 | `thumbnails.ts:13` (firma el original o el procesado); `CLAUDE.md` § Rendimiento | — |
| IMG-002 | Imágenes | URLs firmadas de 1 h con datos en caché que pueden vivir más (pestañas montadas, sin `focusManager` en RN) → imágenes rotas | No verificada | P2 | `thumbnails.ts:4`; `queryClient.ts` con `staleTime` de 60 s y sin refetch en primer plano en RN | — |
| WARD-004 | Inventario | Filtros por categoría, favoritos, color y temporada + orden | Pendiente | P2 | Solo `matchesWardrobeQuery` (nombre o categoría), `core/src/garmentLabels.ts:56` | WARD-001 |
| OUTFIT-002 | Looks | Editar look (renombrar, añadir y quitar prendas) | Pendiente | P2 | `save_outfit` solo inserta (0011) | OUTFIT-001 |
| TRIP-002 | Viajes | Editar viaje (destino y fechas), con tratamiento de los días que quedan fuera de rango | Pendiente | P2 | Trigger `check_trip_day_range` (0009) | TRIP-001 |
| TRIP-003 | Viajes | Quitar el look asignado a un día | Pendiente | P2 | La RPC solo hace upsert (0012); `TripDayRow` sin opción vacía | — |
| TRIP-004 | Viajes | Estado del viaje (próximo, en curso, pasado) calculado a partir de las fechas | Rota | P2 | `trip.status` siempre `upcoming` (0006); se muestra en `TripCard` | — |
| TRIP-005 | Viajes | Aplicar la maleta con IA de forma atómica (RPC) y sin duplicar looks al reaplicar | Parcial | P2 | `packages/data/src/trip/tripPlan.ts:16` ("not atomic"); cada aplicación crea looks nuevos | OUTFIT-001 |
| HOME-002 | Home | "El look de hoy": quitar el placeholder o hacer una versión sin IA (look reciente o favorito + clima local) | Pendiente | P2 | `TodayLookCard.tsx` ("Próximamente"); `get-weather` solo funciona por viaje | Decisión D7 |
| PROF-001 | Perfil | Mostrar las preferencias de estilo: el componente existe y no se monta en ninguna pantalla (tampoco en web) | Parcial | P2 | `apps/mobile/src/features/profile/StylePreferences.tsx` sin importadores | — |
| ONB-001 | Onboarding | Primer uso: onboarding mínimo (3 vías) o borrar el placeholder; `has_completed_onboarding` no se usa | Pendiente | P2 | `app/onboarding.tsx` = `PlaceholderScreen`; `index.tsx:14` nunca lleva ahí | Decisión D8 |
| AUTH-004 | Cuenta | Sesión: refresco al volver a primer plano (`startAutoRefresh` con `AppState`) y riesgo de >2 KB en SecureStore (iOS) | No verificada | P2 | `packages/api/src/client.ts:35`; `secureStorage.ts:5` (ponytail) | — |
| STUDIO-001 | Studio | Decidir y documentar: Studio por selección (actual) o lienzo con arrastrar (PRD §3.4 / T-0602) | Contradicción | P2 | README ("arrastrar, escalar y rotar") frente a `OutfitCanvas.tsx` (solo lectura) y `autoLayoutOutfit` (`core/src/outfit.ts`) | Decisión D9 |
| DOC-001 | Docs | Alinear README, ADR-016, PRD (`PD-05`, colores) y backlog CSV (todo en "Todo") con la realidad | Contradicción | P2 | Ver §5.3 | STUDIO-001 |
| OFF-001 | Sync | Offline real: caché de consultas persistida, colas persistentes (AsyncStorage) y alta de prenda diferida | Pendiente | P2 | `queryClient.ts` ("T-1001 later"); `captureQueue.ts:25` | CAP-001 |
| QA-003 | Calidad | Tests de Edge Functions (Deno), de componentes clave y E2E automatizado de flujos críticos | Pendiente | P2 | Ni `supabase/functions` ni `apps/*` tienen tests | QA-002 |
| CAP-004 | Captura | Clasificación automática al entrar en la revisión (hoy es un botón manual) | Propuesta | P3 | `GarmentForm` `onSuggest` | OPS-001 |
| CAP-005 | Captura | Material y estilo en la prenda (el PRD pide 5 campos; tablas `fabric` y `garment_fabric` sin uso) | Pendiente | P3 | `classify-garment` devuelve `style` pero se descarta; ningún uso de `garment_fabric` | Decisión D10 |
| CAP-006 | Captura | Modo ráfaga | Pendiente | P3 | PRD §3.2; no implementado (la importación cubre el alta en lote) | CAP-003 |
| IMG-003 | Imágenes | Limpiar originales huérfanos (revisión o importación abandonada, `image_asset` sin prenda) | Pendiente | P3 | `garment-review.tsx` `onBack`; `capture.tsx:162` (`clear` del lote anterior) | — |
| WARD-005 | Inventario | Búsqueda semántica: `embed-garment` nunca se llama; `EMBED_URL` necesita un adaptador Nomic que no está en el repo | Parcial | P3 | `useEmbedGarment` y `useSemanticSearch` sin consumidores | WARD-004 |
| WARD-006 | Inventario | Colecciones (CRUD + filtro por chip) | Pendiente | P3 | Tablas `collection` y `collection_item` (0007) sin uso en el código | WARD-004 |
| WARD-007 | Inventario | Persistir el modo de vista (`view_density_pref`); vista "Categorías" (`PD`) | Parcial | P3 | `inventory.tsx` con `useState('editorial')` | — |
| WARD-009 | Inventario | Mostrar el estado del recorte y "Reintentar recorte" en el detalle | Pendiente | P3 | — | CAP-002 |
| OUTFIT-003 | Looks | Guardar `match_score` y veredicto al crear el look | Parcial | P3 | `outfit.match_score` nunca se escribe | — |
| OUTFIT-004 | Looks / Viajes | Marcar como "archivada" una prenda eliminada que siga en looks o en la maleta | Parcial | P3 | `thumbnails.ts` no filtra `deleted_at` | — |
| STUDIO-002 | Studio | Persistir el borrador del Studio entre reinicios | Parcial | P3 | `studioDraft.ts:42` | AUTH-001 |
| TRIP-006 | Viajes | Límite de duración, aviso de "previsión disponible a ≤16 días" y lista de días virtualizada | Parcial | P3 | `enumerateDates` sin tope; `plan-trip` corta a 60 días | — |
| PROF-002 | Perfil | Ajustes: el subtítulo dice "idioma" y no existe; las unidades no tienen efecto | Parcial | P3 | `profile.tsx` ("Apariencia, unidades e idioma") | — |
| SEC-001 | Seguridad | Tablas puente (`outfit_item`, `trip_garment`, `collection_item`) aceptan `garment_id` de otro usuario: no filtra datos, pero puede bloquear el borrado de esa cuenta (FK sin cascada) | Propuesta | P3 | Políticas de `0008_rls.sql` solo por el padre; FK de 0005/0006 | QA-001 |
| QA-004 | Calidad | Regresión visual y a11y de Storybook en CI (`CLAUDE.md` dice que forman parte de CI) | Pendiente | P3 | `ci.yml:42` no las ejecuta | A11Y-001 |
| TRIP-007 | Viajes | Packing Insight, "Outfit Incomplete" y peso/espacio (`PD-09`) | Pendiente / PD | P4 | PRD §3.7 | — |
| DATA-001 | Cuenta | Exportar datos (`PD-11`) | PD | P4 | PRD §3.11 | — |
| NOTIF-001 | Plataforma | Notificaciones (`PD-04`) | PD | P4 | `settings.tsx:41` | — |
| SHARE-001 | Plataforma | Compartir (`PD-03`) | PD | P4 | PRD §3.8 | — |
| PREM-001 | Negocio | Premium y límites por plan (`PD-02`) | PD | P4 | PRD | — |
| ANL-001 | Perfil | Analíticas: Cost per wear, Sustainability, Style Score (`PD-07/08/12`) | PD | P4 | `purchase_price` sin uso | — |
| AGENDA-001 | Home | Agenda diaria (`PD-06`) | PD | P4 | PRD §3.6 | HOME-002 |
| I18N-001 | Plataforma | Idiomas (`PD-10`); hoy la UI está en español con datos de referencia en inglés y etiquetas traducidas | PD | P4 | `core/src/garmentLabels.ts` | — |

---

## 3. Bloqueantes P0

### WARD-001 · Tope fijo de 100 prendas
- **Qué ocurre:** `listGarments` hace `.limit(100)` ordenado por `created_at desc`. Con 101 prendas o más, las más antiguas no aparecen en el inventario, ni se pueden elegir en el Studio, ni meter en la maleta, ni usar en el planificador (que además las descarta al sanear el plan). El inventario dice "100 prendas" mientras Home y Perfil dicen 140.
- **Qué debería ocurrir:** ver y usar todas las prendas; contadores iguales en todas las pantallas.
- **Reproducción:** crear 101 prendas (o insertarlas por SQL) y abrir el inventario: falta la primera y el contador marca 100.
- **Causa:** límite deliberado (comentario `ponytail` en la línea 35). Viola ADR-012 (keyset) y `CLAUDE.md` § Rendimiento.
- **Archivos:** `packages/data/src/garment/garmentRepository.ts`, `useGarments.ts`, `queryKeys.ts`, `apps/*/inventory`, `studio`, `trip/[id]`, `useTripPlanner.ts`, `LookBuilder.tsx`, `TripPackingSection`.
- **Verificación:** test de repositorio con cursor (`created_at`, `id`); con 250 prendas, el inventario carga por páginas y el contador coincide con `countGarments`; Studio y maleta pueden encontrar la prenda 250 (búsqueda en servidor o paginada); sin regresión con 0 o 1 prenda.

### CAP-001 · Captura sin conexión engañosa y con pérdida de datos
- **Qué ocurre:** sin red, la cámara navega a la revisión con `offline=1` y el aviso "la foto se subirá automáticamente". Pero `draft.save()` inserta en Supabase y sin red falla ("No se pudo guardar la prenda"); además, sin caché persistida, categorías y colores vienen vacíos. Si la red vuelve antes de guardar, la prenda se crea con `original_image_id = null` y la subida queda en una cola **en memoria**: si se cierra la app antes de drenarla, la prenda se queda sin foto para siempre (y no se puede editar, ver WARD-002).
- **Qué debería ocurrir (beta):** o el flujo funciona sin red y es persistente (OFF-001), o la app dice claramente "Necesitas conexión para añadir prendas" y no promete nada.
- **Reproducción:** modo avión → cámara → foto → "Usar foto" → rellenar → Guardar → error. Variante: red intermitente → guardar → cerrar la app → la prenda aparece sin imagen.
- **Causa:** diseño a medias de T-0405 (`captureQueue.ts:22-25`, "Session-scoped for now").
- **Archivos:** `apps/mobile/app/capture.tsx`, `garment-review.tsx`, `UploadQueueDrain.tsx`, `packages/store/src/captureQueue.ts`.
- **Verificación:** sin red no se puede llegar a una prenda sin foto; test de store/hook que lo cubra; README y textos corregidos.

### ACC-001 · El borrado de cuenta deja fotos
- **Qué ocurre:** `purgeStorage` usa `bucket.list()` sin `limit` (la API devuelve 100 por defecto) en la raíz y en cada carpeta, y el `catch` se traga cualquier error antes de `deleteUser`. Un usuario con más de 100 originales o recortes conserva ficheros en Storage tras "Eliminar cuenta", aunque la UI promete borrarlo todo.
- **Qué debería ocurrir:** se borran todos los objetos bajo `<uid>/`; si el borrado de Storage falla, no se borra el usuario (o se registra y reintenta) y la UI informa del error.
- **Reproducción:** cuenta con más de 100 imágenes → eliminar cuenta → listar `images/<uid>/original` con `service_role`: quedan ficheros.
- **Causa:** paginación ausente + error silenciado (`delete-account/index.ts:23-33,58-62`).
- **Verificación:** prueba local con más de 100 objetos que deje la carpeta vacía; test unitario de la paginación (extraer la función pura).

### QA-001 · Aislamiento RLS sin pruebas
- **Qué ocurre:** las políticas parecen correctas al leerlas (`0008_rls.sql`), pero solo hay un test pgTAP (`image_asset_path_owner`) y CI no ejecuta `supabase test db`. `CLAUDE.md` exige un "test de aislamiento" por tabla nueva.
- **Qué debería ocurrir:** para cada tabla, el usuario B no puede leer, insertar, actualizar ni borrar filas de A; las RPC rechazan IDs ajenos; Storage niega la carpeta ajena.
- **Hipótesis pendiente de confirmar:** no se ha detectado ninguna fuga leyendo el código (las funciones de Edge con `service_role` comprueban la carpeta). El riesgo es la ausencia de una red de seguridad antes de las migraciones que pide este roadmap (WARD-001, TRIP-005, CAP-007).
- **Verificación:** `supabase/tests/rls_isolation.test.sql` en verde en local y un job de CI con `supabase start` + `supabase test db`.

### LEGAL-001 · Privacidad y términos
- **Qué ocurre:** no hay política de privacidad, términos ni aviso de que las fotos recortadas se procesan con Google Gemini y la original con un servicio propio.
- **Qué debería ocurrir:** documentos publicados, enlazados en el alta y en el perfil, aceptación registrada y declaración de datos en las tiendas.
- **Verificación:** enlaces visibles en login y perfil; textos revisados por ti; los cuestionarios de Google Play (Data Safety) y Apple (App Privacy) se pueden rellenar.

### AI-002 · Gemini en el plan gratuito
- **Qué ocurre:** `classify-garment`, `recommend-outfit` y `plan-trip` usan `GEMINI_KEY` (plan sin determinar). ADR-016 prohíbe el plan gratuito con imágenes en el lanzamiento público.
- **Qué debería ocurrir:** facturación activa o Vertex, o clasificación por imagen desactivada en producción (`recommend-outfit` y `plan-trip` envían solo metadatos de texto).
- **Verificación:** decisión documentada en ADR-016 y clave del proyecto hosted asociada a un proyecto con facturación.

---

## 4. Roadmap priorizado

### Fase 0 — Decisiones (sin código, antes de empezar)
D1–D10 (ver §7.3). Las que bloquean trabajo son **D1** (alcance de la beta: plataformas, privada o pública), **D3** (Gemini), **D5** (dónde se aloja rembg) y **D9** (modelo del Studio).

### Fase 1 — Eliminar bloqueantes y riesgos de datos

| Orden | ID | Objetivo | Prio | Depende | Est. | Criterios de aceptación | Prueba |
|---|---|---|---|---|---|---|---|
| 1 | CAP-001 | Que no se pierdan fotos ni se prometa offline | P0 | — | S | Sin red, la captura informa de que hace falta conexión y no se puede crear una prenda sin foto; no queda el texto "se subirá automáticamente" | Test del hook o store + prueba manual en modo avión |
| 2 | ACC-001 | Borrado de cuenta completo | P0 | — | S | Con 250 objetos en 2 carpetas, tras borrar quedan 0; un fallo de Storage devuelve error y no deja la cuenta a medias | Test de la paginación + prueba local con Storage |
| 3 | QA-001 | Red de seguridad RLS | P0 | — | M | Test pgTAP por tabla (lectura, escritura y borrado cruzados) + RPC + Storage; job de CI | `supabase test db` en verde en CI |
| 4 | AI-001 | Regla de privacidad aplicada en el servidor | P1 | — | XS | `classify-garment` devuelve EMPTY si el asset no es `processed` | Test del filtro (función pura) o probe local |
| 5 | AUTH-001 | Sesiones aisladas en el dispositivo | P1 | — | S | Al cerrar sesión: `queryClient.clear()` y reset de las 4 stores; el usuario B no ve nada de A | Test de stores + prueba manual con 2 cuentas |
| 6 | WARD-001 | Inventario a escala | P0 | QA-001 (deseable) | M | Keyset + scroll infinito; contadores coherentes; Studio, maleta y planificador acceden a todas las prendas | Tests del repo con cursor; prueba con más de 250 prendas |

### Fase 2 — Completar el ciclo de vida de los flujos esenciales

| Orden | ID | Objetivo | Prio | Depende | Est. | Criterios de aceptación | Prueba |
|---|---|---|---|---|---|---|---|
| 7 | HOME-001 | Prendas olvidadas correctas | P1 | — | XS | Una prenda creada hoy y nunca usada no aparece; una creada hace 61 días sí | Test de la regla en `core` + repo |
| 8 | WARD-002 | Editar prenda | P1 | — | M | Editar nombre, categoría, color y temporada con las mismas validaciones del alta; optimista con rollback; móvil y web | Tests del repo y del hook; manual |
| 9 | OUTFIT-001 | Borrar look | P1 | — | S | Confirmación; desaparece de la lista; los días de viaje que lo usaban quedan vacíos | Test del repo + probe del `set null` |
| 10 | TRIP-001 | Borrar viaje | P1 | — | S | Confirmación; desaparecen días, maleta y clima por cascada | Test del repo + probe |
| 11 | TRIP-003 | Quitar el look de un día | P2 | — | XS | Opción "Sin look" en `TripDayRow` | Test |
| 12 | TRIP-004 | Estado del viaje por fechas | P2 | — | XS | "Pasado", "En curso" y "Próximo" calculados en `core` | Test unitario |
| 13 | PROF-001 | Preferencias de estilo visibles | P2 | — | XS | Añadir y quitar etiquetas en el perfil (móvil y web); persisten | Manual + tests del repo ya existentes |
| 14 | CAP-002 | Recorte recuperable | P2 | OPS-001 | S | Al arrancar, las prendas sin recorte se reencolan; no hay bloqueo de cabeza indefinido | Test del drenado |

### Fase 3 — Cerrar la beta privada (operación)

| Orden | ID | Objetivo | Prio | Depende | Est. | Criterios de aceptación | Prueba |
|---|---|---|---|---|---|---|---|
| 15 | OPS-002 | Entorno hosted verificado | P1 | — | S | Checklist: migraciones, funciones, secretos, bucket privado y referencias | Llamadas de humo a cada función |
| 16 | OPS-001 | rembg en producción | P1 | D5 | M | URL estable accesible desde Edge; health check; documentado en `supabase/README.md` | "Sugerir con IA" funciona en el hosted |
| 17 | AI-003 | Coste de IA acotado | P1 | — | M | N llamadas por usuario y hora en cada función de IA (tabla o RPC de contador); respuesta degradada al superarlo | Test del limitador + probe |
| 18 | OPS-003 | Errores visibles | P1 | — | M | Sentry en móvil, web y Edge, sin datos personales; `ErrorBoundary` informa | Error forzado visible en el panel |
| 19 | OPS-004 | Backups | P1 | D6 | S | Backup diario (plan o `pg_dump` programado) + restauración ensayada una vez | Registro de la restauración |
| 20 | STUDIO-001 + DOC-001 | Documentación fiel | P2 | D9 | S | README, ADR-016, PRD y backlog sin contradicciones (§5.3) | Revisión |
| 21 | REL-001 | Build Android de beta | P1 | OPS-002 | S | APK o pista interna con versión 0.1.0 y variables de producción | Instalar en un dispositivo limpio |
| 22 | QA-002 | Smoke test guionizado | P1 | 15–21 | S | Guion de 10 pasos ejecutado sin errores en Android (y web o iOS según D1) | Checklist firmada |

→ **Hito: beta privada.**

### Fase 4 — Beta pública

| Orden | ID | Objetivo | Prio | Depende | Est. | Criterios de aceptación | Prueba |
|---|---|---|---|---|---|---|---|
| 23 | AI-002 | IA con datos protegidos | P0 | D3 | XS | Clave con facturación o Vertex; ADR actualizado | Revisión de la consola |
| 24 | LEGAL-001 | Privacidad y términos | P0 | D2 | M | Documentos publicados y enlazados; aceptación en el alta | Manual |
| 25 | AUTH-003 | Alta segura | P1 | D4 | S | Email verificado; URLs de redirección correctas | Alta real de extremo a extremo |
| 26 | AUTH-002 | Recuperar contraseña | P1 | AUTH-003 | M | Email → enlace → nueva contraseña (móvil por deep link y web) | E2E manual |
| 27 | A11Y-001 | WCAG 2.2 AA | P1 | — | M | Sin fallos A/AA de axe en web; recorrido TalkBack completo | Informe adjunto |
| 28 | REL-002 / REL-003 | iOS y/o web | P1 | D1 | M / S | Según el alcance elegido | Smoke test por plataforma |
| 29 | ONB-001 | Primer uso sin ayuda | P2 | D8 | S | Un usuario nuevo sabe cómo añadir su primera prenda; no hay rutas muertas | Prueba con 2–3 personas |
| 30 | HOME-002 | Home sin "Próximamente" | P2 | D7 | S | Se oculta la tarjeta o hay una versión sin IA | Manual |

→ **Hito: beta pública.**

### Fase 5 — Robustez y experiencia (P2)
CAP-003 → CAP-007 → IMG-001 → IMG-002 → WARD-004 → OUTFIT-002 → TRIP-002 → TRIP-005 → AUTH-004 → OFF-001 → QA-003.

### Fase 6 — Ampliaciones (P3/P4)
CAP-004, CAP-005, CAP-006, IMG-003, WARD-005, WARD-006, WARD-007, WARD-009, OUTFIT-003, OUTFIT-004, STUDIO-002, TRIP-006, PROF-002, SEC-001, QA-004, y los `PD` (TRIP-007, DATA-001, NOTIF-001, SHARE-001, PREM-001, ANL-001, AGENDA-001, I18N-001) a medida que Producto los defina.

---

## 5. Matriz de cobertura

### 5.1 PRD → implementación

| Requisito (PRD) | Implementación real | Estado |
|---|---|---|
| §3.1 Onboarding con 3 vías + "Skip" + no reaparecer | Pantalla placeholder a la que no se llega; `has_completed_onboarding` sin uso | Pendiente (ONB-001) |
| §3.2 Captura Photo | Cámara, revisión y alta; recorte y clasificación bajo demanda | No verificada |
| §3.2 Burst | No existe | Pendiente (CAP-006) |
| §3.2 Import | Selección múltiple + revisión una a una | Parcial (CAP-003) |
| §3.2 Clasificación de 5 campos (category, color, material, season, style) | 3 campos (category, color, season) | Parcial (CAP-005) |
| §3.2 Si falla el recorte, usar el original | Sí (fallback a original) | No verificada |
| §3.2 Captura offline encolada | Rota | Rota (CAP-001 / OFF-001) |
| §3.3 Búsqueda semántica | Backend sin conectar; búsqueda local por nombre | Parcial (WARD-005) |
| §3.3 Colecciones | Solo tablas | Pendiente (WARD-006) |
| §3.3 Tres densidades + persistencia | 2 densidades, sin persistencia | Parcial (WARD-007) |
| §3.3 Favoritos persistentes | Sí, desde el detalle | No verificada |
| §3.3 Virtualización con ≥1.000 prendas | FlashList sí, pero tope de 100 | Rota (WARD-001) |
| §3.3 Estado vacío y sin resultados | Sí | No verificada |
| §3.4 Studio con drag, capas, rotación, undo/redo | Sustituido por selección + disposición automática | Contradicción (STUDIO-001) |
| §3.4 Match Score + sugerencias + conflictos | Sí, en vivo; no se persiste | Parcial (OUTFIT-003) |
| §3.4 "Apply Suggestion" añade la prenda | Las sugerencias son texto, no se aplican | Pendiente (P3, sin fila propia: depende de STUDIO-001) |
| §3.5 Lista "Mis outfits" (PD en PRD) | Implementada | Implementada sin especificación |
| §3.5 Prenda eliminada no rompe looks | Borrado lógico + FK sin cascada | No verificada (OUTFIT-004 para el indicador) |
| §3.6 Forgotten Pieces >60 días | Implementado con fallo | Rota (HOME-001) |
| §3.6 Today's Look | Placeholder | Pendiente (HOME-002) |
| §3.6 Wardrobe Insight / Whispers / `ai_recommendation` | Tabla sin uso | Pendiente (P3/P4) |
| §3.7 Crear viaje + clima | Sí (Open-Meteo, ≤16 días de previsión) | No verificada |
| §3.7 Maleta + look por día | Sí (sin quitar look) | Parcial (TRIP-003) |
| §3.7 Packing Insight + Outfit Incomplete | No; existe "Maleta con IA" (no especificada) | Pendiente (TRIP-007) / implementada sin especificación |
| §3.7 Weight/Space (`PD-09`) | No implementado (correcto) | — |
| §3.8 Style Preferences | Datos + componente sin montar | Parcial (PROF-001) |
| §3.8 Total Items = inventario | Home y Perfil sí; inventario no | Rota (WARD-001) |
| §3.8 Log Out limpia el estado local | No | Rota (AUTH-001) |
| §3.9 Sync multidispositivo / last-write-wins | Solo servidor como fuente de verdad (sin offline) | Parcial (OFF-001) |
| §3.10 Auth (`PD-01`) | Stub de email y contraseña | Parcial (AUTH-002/003) |
| §3.11 Dark mode persistido | Sí | No verificada |
| §3.11 Resto de ajustes "Próximamente" | Sí | Correcto según PRD |
| §12.3 RLS en todas las tablas | Sí | Sin tests (QA-001) |
| §12.4 Borrado de cuenta (`PD` en PRD) | Implementado con fallo | Rota (ACC-001) |
| §12.5 Compresión y EXIF | Sí | No verificada |
| §12.6 Rate limits de IA | No | Pendiente (AI-003) |
| §13.5 Miniaturas derivadas | No | Pendiente (IMG-001) |
| §14 Alternativa accesible al drag (2.5.7) | No aplica con el Studio por selección | Resuelto de hecho si se acepta D9 |
| DELIVERY §5.3 Telemetría PostHog + Sentry | Noop | Pendiente (OPS-003) |
| DELIVERY §5.3 E2E, cobertura de core ≥80 % | Sin E2E; cobertura sin medir | Pendiente (QA-002/003) |

### 5.2 Implementado sin documentación
- Lista y detalle de looks (el PRD lo marcaba `PD`).
- "Maleta con IA" (`plan-trip`): un look por día generado y aplicable.
- Opinión de IA en lenguaje natural sobre el look (veredicto, sugerencias, conflictos).
- Borrado de cuenta completo (el PRD lo marcaba `PD`).
- Cambio de contraseña y nombre de usuario aleatorio editable (`useEnsureUsername`).
- Calendario propio en web; la app web entera (el README la llama "esqueleto").

### 5.3 Contradicciones entre documentos y código
1. **README frente a código:** "lienzo con arrastrar, escalar y rotar" → el lienzo es de solo lectura y los looks se crean por selección. "Funciona sin conexión" → roto. "Tests pgTAP de aislamiento entre usuarios" → solo hay uno, sobre la ruta de imágenes. "Web en esqueleto" → la web está casi completa.
2. **ADR-016 / PD-05:** rembg, recomendación y embeddings figuran como "Pendiente" y están implementados. Dice "Recomendación → Gemini 2.5 Flash" y el código usa `gemini-3.8-flash` en todo.
3. **PRD frente a `CLAUDE.md`:** el PRD dice `primary #000000`; `CLAUDE.md` y el preset dicen `#1c1917` (manda el preset, según `CLAUDE.md`).
4. **PRD:** clasificación de 5 campos frente a 3 en código y README.
5. **Backlog `03-backlog.csv`:** todas las tareas en "Todo", aunque la mayoría están implementadas.
6. **`CLAUDE.md`:** "PR que pasa CI (… visual + a11y)" → CI no ejecuta visual ni a11y.
7. **Taxonomía de categorías:** el PRD §7.3 lista 13 (mezclando ocasión y tipo); la BD tiene 7 planas.
8. **PRD §6.1:** la pestaña Outfits debía abrir el Studio; ahora abre una lista de looks y el Studio es una ruta aparte.

---

## 6. Definición de «beta lista»

### Beta privada (≤20 personas de confianza, Android, invitación directa)
- [ ] P0 técnicos cerrados: WARD-001, CAP-001, ACC-001, QA-001.
- [ ] AUTH-001, HOME-001, WARD-002, OUTFIT-001, TRIP-001, AI-001 cerrados.
- [ ] OPS-002 entorno hosted verificado y OPS-001 rembg en marcha (o decisión explícita de beta sin recorte).
- [ ] OPS-003 errores visibles en Sentry y OPS-004 al menos un backup restaurado.
- [ ] REL-001 APK instalable y QA-002 smoke test superado en 2 dispositivos.
- [ ] Gemini con límite de llamadas (AI-003) o cuota del proveedor vigilada a mano.
- [ ] `pnpm lint`, `typecheck` y `test` en verde, y `supabase test db` en verde.
- [ ] Canal de feedback definido (cómo te reportan fallos).

### Beta pública (abierta o por tienda)
Todo lo anterior, más:
- [ ] LEGAL-001 publicado y AI-002 resuelto.
- [ ] AUTH-002 recuperar contraseña y AUTH-003 email verificado y redirecciones.
- [ ] A11Y-001 sin fallos A/AA en los flujos principales.
- [ ] REL-002 y/o REL-003 según las plataformas elegidas.
- [ ] ONB-001 (primer uso sin ayuda) y HOME-002 (sin placeholders visibles).
- [ ] Cuestionarios de Data Safety y App Privacy rellenados con datos reales.
- [ ] Plan de Supabase que no se pause por inactividad y con backups (D6).
- [ ] Documentación alineada (DOC-001).

---

## 7. Riesgos, dudas y decisiones

### 7.1 Hechos comprobados
- Tope de 100 prendas (`garmentRepository.ts:35`) y de 100 looks (`outfitRepository.ts:35`).
- No existe código para editar prendas, editar o borrar looks, ni editar o borrar viajes.
- Las colas de captura, recorte y Studio están solo en memoria (`captureQueue.ts`, `studioDraft.ts`).
- `delete-account` lista sin paginar e ignora los errores de Storage.
- `embed-garment` y la búsqueda semántica no tienen ningún llamador; `ai_recommendation`, `collection`, `garment_fabric` y `brand` no se usan.
- La telemetría es noop; no hay rate limiting; solo hay un test pgTAP y CI no lo ejecuta.
- Lint, typecheck y 80 tests unitarios en verde.

### 7.2 Inferencias razonables (pendientes de confirmar)
- Las imágenes del inventario pueden romperse si una pestaña queda montada más de 1 h sin refrescar (IMG-002).
- En iOS, abrir la galería puede fallar sin el plugin de `expo-image-picker` (REL-002); hay que comprobar el `Info.plist` generado.
- La sesión de Supabase puede superar 2 KB y dar problemas en SecureStore de iOS (AUTH-004).
- El proyecto hosted puede no tener rembg ni `EMBED_URL` configurados; en ese caso "Sugerir con IA" siempre muestra "No se pudo quitar el fondo…".
- En el plan Free, Supabase pausa los proyectos inactivos y no ofrece backups descargables: es un riesgo para una beta larga.
- `plan-trip` envía como mucho 120 prendas sin orden definido, así que un armario grande recibe una muestra arbitraria.

### 7.3 Decisiones que te corresponden
- **D1 Alcance de la beta:** ¿solo Android?, ¿también iOS?, ¿también web?, ¿privada o pública desde el principio?
- **D2 Textos legales:** responsable del tratamiento, jurisdicción y uso de datos para mejorar la IA (`PD` en PRD §11.7).
- **D3 Gemini:** ¿activar facturación o Vertex, o lanzar la beta pública sin clasificación por imagen?
- **D4 Alta:** ¿abierta con verificación de email o solo por invitación?
- **D5 rembg:** ¿dónde se aloja (VPS propio, Cloud Run, Fly…) y con qué presupuesto? Es el único coste real de la IA en la beta (ADR-016).
- **D6 Supabase:** ¿plan Pro (backups, sin pausa) o backups propios con `pg_dump`?
- **D7 Today's Look:** ¿ocultarlo en la beta o hacer una versión sin IA?
- **D8 Onboarding:** ¿mínimo propio o solo estados vacíos con CTA?
- **D9 Studio:** ¿se acepta el Studio por selección (más simple y accesible por defecto) como definitivo, o se mantiene el lienzo con arrastrar del PRD?
- **D10 Material y estilo:** ¿forman parte de la beta o se aplazan?

---

## 8. Primer paso recomendado

**`CAP-001`: cerrar la ruta sin conexión engañosa (S, ½–1 día).**

Por qué esta antes que las demás:
- Es el **único camino que hoy pierde datos del usuario** (fotos o prendas sin imagen).
- No depende de ninguna decisión ni de ningún servicio externo.
- El cambio es pequeño y queda en `apps/mobile` y `packages/store`.
- Corrige a la vez una promesa falsa de la UI y del README.

Después, en este orden: **ACC-001** (S, compromiso legal de borrado) → **QA-001** (red de seguridad antes de tocar más BD) → **WARD-001** (el bloqueante de mayor impacto para cualquier armario real).

En paralelo, sin código: decide **D1, D3, D5 y D9**; condicionan la fase 3 y la beta pública.
