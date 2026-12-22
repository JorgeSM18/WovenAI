# Servicio de visión (`woven-vision`)

Servicio propio (FastAPI, solo CPU) que usan las Edge Functions para todo lo que
necesita un modelo (ADR-016). Las fotos no salen de tu infraestructura.

| Ruta            | Entrada             | Salida                                                                                |
| --------------- | ------------------- | ------------------------------------------------------------------------------------- |
| `POST /process` | foto original       | prenda sin fondo, enderezada y centrada en un lienzo 3:4 (WebP 1200×1600) + miniatura |
| `POST /analyze` | prenda ya recortada | categoría, color, estampado, material, temporada, estilo y vector de 768              |
| `POST /embed`   | texto               | vector de 768 (mismo espacio que las prendas: búsqueda semántica)                     |
| `GET /health`   | —                   | comprobación de vida                                                                  |

`/process` no genera ni repinta nada: recorta, gira y escala los píxeles de la foto, así
que el color, el estampado y los logos son siempre los reales. La original se conserva.

## Modelos

Los pesos se descargan al construir la imagen, con suma de comprobación.

| Uso                  | Modelo                   | Licencia   | Medido (i7-8750H, sin GPU)                                      |
| -------------------- | ------------------------ | ---------- | --------------------------------------------------------------- |
| Recorte              | BEN3 (OpenVINO)          | MIT        | 12–22 s por foto, ~2,3 GB de RAM                                |
| Atributos y vectores | Marqo FashionSigLIP      | Apache-2.0 | 0,3–0,9 s por foto; 94,9 % de categorías acertadas en 156 fotos |
| Color                | sin IA (píxeles, CIELAB) | —          | instantáneo                                                     |

Comparados con 19 fotos reales CC0 (camisetas, camisas, pantalones, vestidos, chaquetas,
calzado y accesorios):

| Alternativa                       | Por qué no                                                            |
| --------------------------------- | --------------------------------------------------------------------- |
| `isnet-general-use` (el anterior) | 3,9 s, pero deja fondo o se come partes de la prenda en varias fotos  |
| `u2net_cloth_seg`                 | 4,6 s y 3,6 GB, con varios fallos graves                              |
| `birefnet-general-lite`           | 21–42 s y ~6 GB                                                       |
| RMBG-1.4 / RMBG-2.0               | licencia no comercial                                                 |
| CatVTON, IDM-VTON, OOTDiffusion   | licencia no comercial; reinventan píxeles de la prenda y exigen GPU   |
| StableVITON                       | sin licencia declarada                                                |
| FASHN VTON 1.5                    | licencia válida, pero viste a una persona: no es una foto de catálogo |
| _Ghost mannequin_                 | no hay ningún modelo abierto con licencia comercial                   |
| SigLIP 2 base (atributos)         | 76 % de categorías acertadas                                          |

Estampado, material, temporada y estilo no tienen evaluación etiquetada: son
sugerencias que el usuario puede corregir. El material es la menos fiable.

## Local

```bash
docker build -t woven-vision services/rembg
docker run -d --name woven-vision --restart unless-stopped -p 127.0.0.1:7861:7860 woven-vision
```

En `supabase/functions/.env`: `VISION_URL=http://host.docker.internal:7861`.

Prueba real de todo el flujo (subir → recortar → analizar → guardar → buscar → borrar):

```bash
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=<anon> node supabase/tests/remove-background.e2e.mjs foto.jpg
```

## Despliegue de la beta: este portátil + Tailscale Funnel

El proyecto hosted puede usar el contenedor del portátil publicado con
[Tailscale Funnel](https://tailscale.com/kb/1223/funnel) (HTTPS gratis) bajo una **ruta
aleatoria**: sin ella la URL devuelve 404. `VISION_URL` solo vive en los secretos de Supabase.

```bash
# MSYS_NO_PATHCONV evita que Git Bash convierta la ruta en una de Windows.
SECRET=$(node -e "process.stdout.write(require('crypto').randomBytes(24).toString('base64url'))")
MSYS_NO_PATHCONV=1 tailscale funnel --bg --yes --set-path "/$SECRET" http://127.0.0.1:7861
printf 'VISION_URL=https://<nodo>.<tailnet>.ts.net/%s\n' "$SECRET" > /tmp/vision.env
pnpm exec supabase secrets set --env-file /tmp/vision.env && rm /tmp/vision.env
```

Funnel debe estar activado en la política del tailnet (la primera vez el CLI da el
enlace). Para rotar la ruta: `tailscale funnel reset` y repetir. Con `VISION_TOKEN` en el
contenedor y en los secretos, el servicio exige además `Authorization: Bearer`.

Limitaciones reales: solo funciona con el portátil encendido, Docker abierto y Tailscale
conectado, y procesa las fotos de una en una. Si no responde, la prenda se guarda con la
foto original y `usePendingImageWork` la completa cuando vuelve.

## Alojamiento definitivo (decisión D5)

Necesita ~4 GB de RAM y una CPU x86-64.

- **Oracle Cloud Always Free** (VM ARM, hasta 24 GB): gratis y siempre encendida; pide
  tarjeta para verificar la cuenta. Sin probar: habría que construir la imagen para ARM.
- **Google Cloud Run:** cuota gratuita y escala a cero, pero exige facturación activa.
- **Hugging Face Spaces:** desde 2026 los Spaces Docker requieren PRO.
- Render/Koyeb gratis: 512 MB de RAM, insuficiente.
