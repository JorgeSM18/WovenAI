---
title: Woven rembg
sdk: docker
app_port: 7860
---

# Servicio de recorte de fondo (rembg)

Servicio propio que usa la Edge Function `remove-background` (ADR-016). Es
[rembg](https://github.com/danielgatis/rembg) (MIT) en CPU, sin GPU ni APIs de pago.

## Modelo: `isnet-general-use` (Apache-2.0)

Medido en local (CPU, fotos de 1536×2048 y 1200×630):

| Modelo                  | Licencia         | Resultado                                                             |
| ----------------------- | ---------------- | --------------------------------------------------------------------- |
| `isnet-general-use`     | Apache-2.0       | **Elegido.** ~3–4 s por foto, ~2 GB de RAM, bordes y mangas completos |
| `u2net`                 | Apache-2.0       | Similar en velocidad, pero recortó una manga en la prueba             |
| `birefnet-general-lite` | MIT              | El contenedor murió por memoria (8 GB compartidos); inviable en CPU   |
| `bria-rmbg` (RMBG-2.0)  | **No comercial** | Prohibido (ADR-016). Ojo: es el modelo **por defecto** de rembg       |

La Edge Function envía siempre el modelo de forma explícita (`REMBG_MODEL`, por
defecto `isnet-general-use`). La imagen solo incluye ese modelo y `/models` es de
solo lectura, así que pedir otro falla en vez de descargarlo.

## Local

```bash
docker build -t woven-rembg services/rembg
docker run -d --name woven-rembg -p 7860:7860 woven-rembg
```

En `supabase/functions/.env`: `REMBG_URL=http://host.docker.internal:7860/api/remove`.

Prueba real de todo el flujo (subir → recortar → guardar → recuperar → borrar):

```bash
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=<anon> node supabase/tests/remove-background.e2e.mjs foto.jpg
```

## Hosted gratis: Hugging Face Spaces (Docker)

1. Crea un Space con SDK **Docker** (hardware gratuito _CPU basic_: 2 vCPU, 16 GB).
2. Sube `Dockerfile` y este `README.md` (la cabecera YAML es la configuración del Space).
3. `supabase secrets set REMBG_URL=https://<usuario>-<space>.hf.space/api/remove`
   (y `REMBG_TOKEN=<token HF de lectura>` si el Space es **privado**, recomendado).
4. `supabase functions deploy remove-background classify-garment delete-account`
   y `supabase db push` (migración 0016).

Limitaciones reales: el Space gratuito se duerme tras ~48 h sin uso y tarda en
despertar (la app conserva la foto original y reintenta sola); las fotos pasan
por la infraestructura de Hugging Face (el servicio no las guarda).
