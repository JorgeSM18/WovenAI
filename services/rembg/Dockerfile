# Servicio de visión de Woven (ADR-016): recorte, presentación, atributos y
# embeddings en CPU, sin GPU ni APIs externas. Lo llaman las Edge Functions
# (secreto VISION_URL). Uso y despliegue: ver services/rembg/README.md.
FROM python:3.15-slim

ENV MODELS_DIR=/models \
    NUMBA_CACHE_DIR=/home/app/numba \
    PIP_NO_CACHE_DIR=1 \
    PYTHONUNBUFFERED=1

# Pesos dentro de la imagen (arranca sin descargar nada) y fijados por SHA-256.
ADD --chmod=644 --checksum=sha256:798ff57f5cd8eef08eb8475f663369644ace44af14e2f3f261146e2322379af2 \
    https://github.com/danielgatis/rembg/releases/download/v0.0.0/ben3.onnx \
    /models/ben3.onnx
ADD --chmod=644 --checksum=sha256:dae6e934667af50590c3d0ca69c7b14edc71f4df1b4f670e5ba6bc623495b691 \
    https://huggingface.co/Marqo/marqo-fashionSigLIP/resolve/c56244cc94f92419e8369fa71efdaf403b124ce8/onnx/vision_model_int8.onnx \
    /models/siglip_vision.onnx
ADD --chmod=644 --checksum=sha256:f5a7995e029c6ee9346fa46857661c4a171d28b164fa7703b85a527d73adf170 \
    https://huggingface.co/Marqo/marqo-fashionSigLIP/resolve/c56244cc94f92419e8369fa71efdaf403b124ce8/onnx/text_model_int8.onnx \
    /models/siglip_text.onnx
ADD --chmod=644 --checksum=sha256:5bc9b16db0e7adf5c9a2bd57f8f9c8e6ebdaabe75679cc956d007f78036d5b4a \
    https://huggingface.co/Marqo/marqo-fashionSigLIP/resolve/c56244cc94f92419e8369fa71efdaf403b124ce8/tokenizer.json \
    /models/siglip_tokenizer.json
# `ADD --chmod=644` deja también la carpeta sin permiso de entrada.
RUN chmod 755 /models

WORKDIR /srv
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY app.py .

# Usuario sin privilegios; puerto 7860.
RUN useradd -m -u 1000 app
USER app
# Comprueba que los modelos cargan y deja compilado PyMatting (arranque más rápido).
RUN python -c "import app"
EXPOSE 7860
HEALTHCHECK --interval=30s --start-period=90s CMD ["python", "-c", "import urllib.request as u; u.urlopen('http://127.0.0.1:7860/health', timeout=5)"]
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "7860", "--log-level", "warning"]
