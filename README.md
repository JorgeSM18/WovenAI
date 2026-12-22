# Woven — armario digital con IA

Woven es una app móvil y web para digitalizar tu armario: fotografías tus prendas, una IA propia les
quita el fondo y reconoce qué son, y a partir de ahí creas outfits, planificas viajes
con la previsión del tiempo y descubres las prendas que llevas tiempo sin usar.

Proyecto personal full‑stack: producto, diseño, arquitectura, backend e IA, construido como un
monorepo TypeScript con **Expo / React Native** y **Supabase**.

|                                             Inventario                                              |                                              Captura                                               |                                         Outfits                                         |                                        Viajes                                        |
| :-------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------: |
| <img src="design/inventory_woven_2.0_scalable/screen.png" width="180" alt="Pantalla de inventario"> | <img src="design/capture_woven_final/screen.png" width="180" alt="Pantalla de captura de prendas"> | <img src="design/outfits_woven_final/screen.png" width="180" alt="Pantalla de outfits"> | <img src="design/trips_woven_final/screen.png" width="180" alt="Pantalla de viajes"> |

<sub>Mockups de diseño (`design/`); la app implementada sigue el Design System actual.</sub>

## Funcionalidades

- **Captura de prendas** con cámara o importación múltiple desde la galería. Las imágenes se
  redimensionan, recomprimen y pierden los metadatos EXIF (geolocalización) antes de subirse.
  Las fotos sin revisar y el recorte pendiente se retoman al volver la conexión.
- **Foto de catálogo**: quita el fondo, endereza y centra cada prenda sobre un fondo uniforme, sin
  repintar nada. La foto original se conserva y se puede volver a ella.
- **Clasificación automática**: categoría, color, estampado, material, temporada y estilo, siempre
  editables. Si falla, el formulario manual sigue funcionando.
- **Inventario** con filtros, búsqueda por texto y por significado, prendas parecidas, colecciones,
  favoritos y listas virtualizadas.
- **Studio de outfits**: lienzo con arrastrar, escalar y rotar, **puntuación de combinación** y
  sugerencias con tus prendas. **El look de hoy** según el tiempo de tu ciudad.
- **Viajes**: planificación por días con la previsión meteorológica (Open‑Meteo) y asignación de
  outfits a cada día, a mano o con la maleta automática.
- **Prendas olvidadas**: la home destaca lo que no te pones desde hace más de 60 días.
- **Perfil**: avatar, preferencias de estilo, tema claro/oscuro y borrado de cuenta completo
  (datos + ficheros).

## Stack

| Capa    | Tecnología                                                                               |
| ------- | ---------------------------------------------------------------------------------------- |
| Móvil   | Expo 57, React Native 0.86, React 19, Expo Router                                        |
| Estilos | NativeWind 4 + preset de Tailwind compartido (Design System propio)                      |
| Estado  | TanStack Query (servidor) · Zustand (UI efímera)                                         |
| Backend | Supabase: Postgres + Row Level Security, Storage privado, Edge Functions (Deno)          |
| IA      | Servicio propio en CPU: BEN3 (recorte) · FashionSigLIP + pgvector (atributos y búsqueda) |
| Calidad | TypeScript estricto, Zod en las fronteras, Vitest, pgTAP, Storybook, ESLint, Prettier    |
| Tooling | pnpm workspaces + Turborepo, GitHub Actions                                              |

## Arquitectura

```
apps/
  mobile/      App Expo (pantallas, navegación, integración nativa)
  web/         SPA Vite con las mismas funciones
packages/
  core/        Dominio puro: tipos y reglas, sin React ni Supabase
  api/         Cliente Supabase, tipos generados de la BD y llamadas a Edge Functions
  data/        Repositorios + hooks de TanStack Query (única vía de acceso a datos)
  store/       Estado de UI y colas offline (Zustand)
  ui/          Design System: átomos, moléculas y plantillas (Atomic Design) + Storybook
  config/      Preset de Tailwind, ESLint y TypeScript compartidos
supabase/
  migrations/  Esquema, RLS, RPCs y storage (migraciones forward‑only)
  functions/   Edge Functions: IA, subida firmada, clima, borrado de cuenta
  tests/       Tests pgTAP de aislamiento entre usuarios
services/
  rembg/       Servicio de visión (recorte, atributos y embeddings)
```

Decisiones clave (documentadas como ADR en [`docs/ARCHITECTURE`](docs/ARCHITECTURE)):

- **Límites de dependencia forzados por lint**: `presentation → data (hooks) → core`. La UI nunca
  llama a Supabase directamente, y `packages/ui` no conoce la capa de datos.
- **Seguridad por defecto**: RLS en todas las tablas, bucket privado con URLs firmadas y
  aislamiento por carpeta de usuario. Todo lo que usa secretos o terceros vive en Edge Functions,
  nunca en el cliente.
- **Privacidad en la IA**: las fotos solo llegan al servicio de visión propio; ningún proveedor
  externo de IA recibe nada.
- **IA intercambiable y tolerante a fallos**: detrás de una interfaz, con salidas validadas y
  _fallbacks_ para que un fallo nunca bloquee al usuario. Lo que se resuelve con reglas (looks,
  maleta) no usa modelos.
- **Design System con tokens** (color, espaciado, tipografía) como única fuente de verdad, con modo
  oscuro por tokens y un test que bloquea cambios no intencionados.

La especificación completa está en [`docs/`](docs): PRD, arquitectura técnica, plan de entrega y
guía de desarrollo.

## Puesta en marcha

Requisitos: Node ≥ 20, pnpm 9 y Docker (para Supabase local).

```bash
pnpm install
pnpm db:start                                  # Supabase local (Postgres, Auth, Storage)
cp apps/mobile/.env.example apps/mobile/.env   # rellenar URL y clave publishable
pnpm --filter mobile start                     # Expo
pnpm --filter web dev                          # web (copiar antes apps/web/.env.example a .env)
```

El recorte y la clasificación necesitan el [servicio de visión](services/rembg/README.md) y su
dirección en `VISION_URL` (ver
[`supabase/functions/.env.example`](supabase/functions/.env.example)). Sin él la app funciona
igual, con la foto original y los campos rellenados a mano.

Comandos habituales:

```bash
pnpm lint && pnpm typecheck && pnpm test   # lo mismo que ejecuta el CI
pnpm --filter @woven/ui storybook          # catálogo del Design System
pnpm gen:types                             # regenerar tipos de la BD
```

## Estado

Candidata a beta: la web está probada de extremo a extremo en local; falta probar esta versión en un
móvil y desplegarla. Lo pendiente está en
[`docs/DELIVERY/07-auditoria-beta.md`](docs/DELIVERY/07-auditoria-beta.md). La interfaz está en español.

## Autor

**Jorge Sánchez** — diseño, desarrollo y arquitectura.

© 2026 Jorge Sánchez. Todos los derechos reservados.
