# Woven — Privacidad: qué datos hay, dónde están y qué falta decidir

> 2026-12-23 · T-1301. Inventario técnico hecho leyendo el código y la base de datos.
> **No es una política de privacidad ni acredita cumplimiento del RGPD o la LOPDGDD.** Los puntos
> marcados ⚖️ los decide el responsable del tratamiento, con asesoramiento legal.

## 1. Datos y finalidad

| Dato | Dónde | Para qué | Cuándo se borra |
|---|---|---|---|
| Correo, hash de contraseña | Supabase Auth; copia del correo en `profile.email` | Cuenta | Al eliminar la cuenta |
| IP, navegador y hora de cada sesión | Supabase Auth (`auth.sessions`, registro de auditoría) | Seguridad; lo guarda Supabase | Sesiones: con la cuenta. Registros: plazo de Supabase, **sin comprobar** |
| Nombre visible, avatar, ciudad, preferencias | `profile` | Personalización, tiempo de hoy | Al editarlo o al eliminar la cuenta |
| Fotos de prendas (original, recorte y miniatura) | Storage, bucket privado `images` | Armario | Al borrar la prenda si ningún look la usa; siempre con la cuenta |
| Prendas, looks, colecciones, estilos | Postgres | Armario y sugerencias | Al borrarlos o con la cuenta |
| Viajes (destino y fechas) y su tiempo | Postgres | Maleta | Al borrarlos o con la cuenta |
| Contador de usos por hora | `ai_usage` | Evitar abusos | 7 días |

- Una foto puede mostrar personas o el interior de una casa: es un dato personal aunque se pida una prenda.
- La ciudad y los viajes revelan ubicación y ausencias. No se usa el GPS del dispositivo.
- El vector de cada prenda describe la ropa, no a la persona.
- `profile.email` duplica el correo de Auth. Es minimizable en una migración futura.

## 2. Quién recibe datos

| Proveedor | Qué recibe | Pendiente ⚖️ |
|---|---|---|
| Supabase (base de datos, fotos, cuentas) | Todo | Región del proyecto, contrato de encargo (DPA) y subencargados |
| Servicio de visión propio | La foto y las búsquedas de texto, sin identificar al usuario; no guarda nada | Hoy está en un portátil detrás de Tailscale Funnel: decidir alojamiento definitivo |
| Open-Meteo | Nombre de la ciudad o destino y coordenadas, desde el servidor: no ve la IP ni la cuenta | Condiciones de uso comercial |
| Correo de Supabase Auth | Correo del usuario | Proveedor SMTP para producción |
| Hosting de la web, tiendas de apps | IP y navegador | Sin elegir |

No hay analítica, publicidad, SDK de terceros ni IA externa. La clasificación es automática, se puede
corregir antes de guardar y no produce efectos sobre la persona (no parece encajar en el art. 22 RGPD ⚖️).

## 3. Medidas técnicas comprobadas

- Aislamiento entre usuarios en base de datos, almacenamiento y funciones (`security.e2e.mjs`, `isolation.test.sql`).
- Las fotos se recodifican antes de subir y pierden los metadatos. Probado en web con una foto con GPS:
  ninguna de las copias guardadas lo conserva. En móvil usa otro mecanismo, **sin probar en dispositivo**.
- Eliminar la cuenta borra fotos y datos, también con looks y viajes.
- Permisos de Android: cámara, Internet y vibración. Sin micrófono ni acceso general a archivos. Copia de
  seguridad de Android desactivada.
- Los registros de las funciones llevan códigos de error y tiempos, no correos ni fotos.

## 4. Derechos de las personas

| Derecho | Estado |
|---|---|
| Rectificación | En la app, salvo el correo (no hay pantalla para cambiarlo) |
| Supresión | En la app |
| Acceso y portabilidad | **No hay exportación** (`PD-11`). Mientras, a mano: tablas del usuario y su carpeta de Storage |
| Oposición, limitación, reclamación ante la AEPD | Requieren canal de contacto y texto legal ⚖️ |

## 5. Cookies y almacenamiento en el dispositivo

La web no usa cookies, `sessionStorage` ni IndexedDB (comprobado en navegador). Usa `localStorage`:

| Clave | Contenido | Por qué |
|---|---|---|
| `sb-…-auth-token` | Sesión | Mantener la sesión que la persona ha iniciado |
| `woven-theme` | Claro u oscuro | Preferencia elegida por ella |
| `woven-studio` | Look a medias | No perder lo que está haciendo |

En móvil: sesión y tema en el almacén seguro; look a medias y fotos sin revisar en la carpeta de la app.

**No se ha puesto banner.** Todo sirve para prestar lo que la persona pide o recordar lo que elige, los casos
que la [guía de cookies de la AEPD](https://www.aepd.es/guias/guia-cookies.pdf) trata como exentos del
consentimiento del art. 22.2 LSSI. Conviene explicarlo en la política de privacidad. **Si se añade
analítica, publicidad o contenido de terceros, esta conclusión deja de valer.**

## 6. Decisiones del responsable ⚖️

1. **Identidad y contacto** del responsable (LSSI art. 10, RGPD art. 13); si procede, delegado de protección de datos.
2. **Base jurídica** de cada finalidad de la tabla 1.
3. **Política de privacidad, términos y aviso legal**, enlazados desde el alta y el perfil. **No existen**: bloquean la beta pública y las tiendas (`LEGAL-001`).
4. **Edad mínima.** En España el consentimiento propio vale desde los 14 años (LOPDGDD art. 7). Hoy no se pregunta la edad.
5. **Plazos**: cuentas inactivas, copias de seguridad y registros.
6. **Encargados**: firmar los DPA y revisar región y transferencias internacionales de la tabla 2.
7. **Portabilidad**: definir `PD-11`.
8. **Registro de actividades** (art. 30) y si hace falta evaluación de impacto; las tablas 1 y 2 sirven de borrador.
9. **Brechas**: quién avisa a la AEPD, en 72 horas, y a las personas afectadas.
