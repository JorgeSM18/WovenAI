# Woven — Auditoría de seguridad, web y producción

> 2026-12-23 · T-1301 · rama `fix/T-1301-auditoria-seguridad`. Probado contra una copia local (Supabase,
> funciones y visión reales) con cuentas inventadas. **El proyecto alojado y la app en un móvil real no se
> han probado.** Privacidad y cookies: [`02-privacidad.md`](02-privacidad.md).

Severidad: P0 crítica · P1 grave · P2 relevante · P3 menor.

## 1. Hallazgos corregidos

| # | Sev. | Hallazgo (evidencia) | Impacto | Solución |
|---|---|---|---|---|
| 1 | P0 | `delete-account` devolvía `delete_failed` a quien tuviera un look, **con las fotos ya borradas** | Pérdida de datos y derecho de supresión roto | Claves foráneas diferidas (`0018`) |
| 2 | P0 | La web compilada para producción salía en blanco (`globalThis.expo` y `exports` sin definir) | La web no se podía publicar | `apps/web/vite.config.ts`; CI abre ahora la página |
| 3 | P1 | Se podía poner el correo de otra persona en `profile.email` | Impedía que se registrara | Solo se editan las preferencias (`0018`) |
| 4 | P1 | El token de una cuenta borrada seguía subiendo fotos hasta 1 h | Fotos huérfanas para siempre | `can_upload()` en la política de Storage |
| 5 | P1 | Contraseña cambiable con una sesión abierta, sin la actual | Robo de cuenta desde un dispositivo ajeno | Se pide en web y móvil; en el servidor **hay que activarlo** (§4) |
| 6 | P2 | Cualquiera publicaba marcas visibles para todos | Contenido ajeno en la app | Política de `brand` |
| 7 | P2 | El servidor admitía contraseñas de menos de 8 caracteres | Cuentas débiles | `config.toml`; activar en el alojado |
| 8 | P2 | Clima y subidas sin límite de uso | Agotar cuotas y espacio | 60 y 300 por hora; tope de ficheros |
| 9 | P2 | Textos sin límite en la base de datos | Abuso de espacio | Restricciones de longitud |
| 10 | P2 | Web sin CSP ni cabeceras de seguridad | Una XSS podría robar la sesión | `apps/web/vite.site.ts` |
| 11 | P2 | Dependencias: 92 avisos, 5 críticos | Sobre todo herramientas de desarrollo | Quedan 11, ninguno crítico (§3) |
| 12 | P2 | Servicio de visión: `/docs` público, token comparado sin tiempo constante, tamaño sin límite previo | Facilita ataques | `services/rembg/app.py` |
| 13 | P2 | Android pedía micrófono, superposición y almacenamiento, y permitía copias de seguridad | Permisos excesivos | `apps/mobile/app.json` |
| 14 | P2 | Rutas inexistentes redirigían a inicio; todas las páginas con el mismo título | SEO y accesibilidad (WCAG 2.4.2) | `RootLayout.tsx` |
| 15 | P3 | Pantallas sin encabezados; el foco no iba al contenido al navegar | Lectores de pantalla | `Text`, cabeceras y `AppLayout` |
| 16 | P3 | 1,3 MB de iconos y todas las pantallas en la primera carga | Carga lenta | Fuentes WOFF2, iconos en 3 KB, rutas bajo demanda |
| 17 | P2 | En la web no se comunicaba qué filtro, color, día o sección estaba seleccionado, ni el valor de la puntuación (axe no lo detecta) | Lectores de pantalla (WCAG 4.1.2) | `toggleState.ts`, componentes base y regla de lint |
| 18 | P2 | El lint de límites entre capas no detectaba ninguna infracción (no las había) | Un acceso a Supabase desde la interfaz habría pasado el CI | `eslint.config.mjs`, con test |
| 19 | P3 | Los diálogos no tenían nombre y el foco empezaba en el fondo invisible | Lectores de pantalla y teclado | `DateField`, `ConfirmDialog` |
| 20 | P3 | La maleta contaba prendas ya eliminadas del armario | Dato incorrecto | `useTripPlanner.ts` |
| 21 | P3 | Storybook no compilaba y el CI no lo comprobaba | Actualizaciones sin control | `packages/config`, `ci.yml` |

**Resistió los ataques:** lectura y escritura entre usuarios (tablas, RPC, fotos, URL firmadas, `../`),
funciones sin sesión o con token falso, HTML/SVG y ficheros de más de 20 MB, bomba de descompresión,
inyección en filtros y búsquedas, y sesiones tras cambiar la contraseña o salir. Sin secretos en los 120
commits (gitleaks). CSRF no aplica: la sesión va en una cabecera, no en cookies.

## 2. Web

- **SEO.** Solo `/login` es indexable; lo demás lleva `noindex` (cabecera y meta). Hay descripción, Open
  Graph, `robots.txt`, manifest e iconos. `canonical` y `sitemap.xml` se generan al definir `VITE_SITE_URL`.
  Sin datos estructurados: no hay contenido público que describir. Una ruta inexistente muestra su página de
  error con `noindex`, pero el servidor responde 200, propio de una SPA.
- **Lighthouse** (`/login`, laboratorio): móvil 86 rendimiento, 100 accesibilidad, 100 prácticas, 100 SEO;
  LCP 3,0 s, CLS 0. Escritorio: 100 en todo, LCP 0,7 s. No hay datos de usuarios reales.
- **Accesibilidad.** axe (WCAG 2.2 A/AA): 0 fallos en 13 rutas en oscuro y 11 en claro a 375 px. Falta
  probar con TalkBack, VoiceOver y NVDA.

## 3. Riesgos aceptados por ahora

- `decode-uri-component` (alta, denegación de servicio): va en la app móvil por `expo-router`; un enlace
  malicioso podría bloquearla. La versión corregida es solo ESM. Actualizar con Expo.
- `image-size`, `plist`, `glob`, `minimatch`, `uuid` y `zod` 3 de Expo/Metro: solo en el equipo que compila.
- `zod` 3 en las funciones Edge: el aviso afecta a colecciones con límites; pasar a la 4 es una tarea aparte.
- Sesión en `localStorage` (diseño de Supabase para SPA): la protege la CSP. `style-src` admite
  `'unsafe-inline'` porque React Native Web lo necesita.
- `GOTRUE` no pide la contraseña actual tras un enlace de recuperación: es lo esperado.

## 4. Antes de publicar

**Proyecto alojado**
- [ ] Copia de seguridad y, después, migraciones `0017` y `0018`; desplegar todas las funciones.
- [ ] `VISION_URL` y un `VISION_TOKEN` largo en ambos lados.
- [ ] Auth: mínimo 8 caracteres, **exigir contraseña actual**, confirmar correo, SMTP propio y URL de redirección.
- [ ] Comprobar que el bucket `images` es privado y la región del proyecto.
- [ ] Copias de Postgres **y de Storage**, con una restauración ensayada (`OPS-004`).

**Web**
- [ ] Elegir hosting y dominio con HTTPS; definir `VITE_SITE_URL`.
- [ ] `_headers` y `_redirects` valen para Cloudflare Pages y Netlify; en otro hay que trasladarlos.
- [ ] Repetir Lighthouse y revisar las cabeceras en el dominio final.

**App y operación**
- [ ] Probar en un Android real el recorrido completo, también eliminar la cuenta.
- [ ] Alojamiento estable del servicio de visión y aviso de errores (`OPS-001`, `OPS-003`).
- [ ] Textos legales y decisiones de [`02-privacidad.md`](02-privacidad.md) §6.

## 5. Repetir las pruebas

```sh
pnpm exec supabase start && pnpm exec supabase test db
SUPABASE_URL=… SUPABASE_ANON_KEY=… SUPABASE_SERVICE_ROLE_KEY=… node supabase/tests/security.e2e.mjs
```

El CLI de Supabase (hasta 2.122) no admite `require_current_password`: en local sale como aviso; `STRICT=1`
lo convierte en fallo.
