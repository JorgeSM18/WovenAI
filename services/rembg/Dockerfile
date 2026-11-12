# Servicio de recorte de fondo de Woven (ADR-016): rembg (MIT) en CPU, sin GPU.
# Lo llama la Edge Function `remove-background` (secreto REMBG_URL).
# Local y hosted (Hugging Face Spaces, plan gratuito): ver services/rembg/README.md.
FROM python:3.11-slim

# Los pesos se guardan en la imagen: el contenedor arranca sin descargar nada.
ENV U2NET_HOME=/models \
    PIP_NO_CACHE_DIR=1 \
    PYTHONUNBUFFERED=1

RUN pip install "rembg[cpu,cli]==2.0.87"

# Modelo por defecto (ver README para la comparativa). Debe coincidir con el
# secreto REMBG_MODEL de la Edge Function; otro modelo se descargaría al vuelo.
ARG REMBG_MODEL=isnet-general-use
RUN python -c "from rembg import new_session; new_session('${REMBG_MODEL}')" \
    && chmod -R a+rX /models

# Hugging Face Spaces ejecuta como uid 1000 y espera el puerto 7860.
RUN useradd -m -u 1000 app
USER app
EXPOSE 7860
CMD ["rembg", "s", "--host", "0.0.0.0", "--port", "7860", "--log_level", "warning"]
