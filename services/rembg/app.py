"""Servicio de visión de Woven (ADR-016): todo en CPU, sin APIs externas.

POST /process  foto            -> prenda recortada y presentada como en un catálogo
POST /analyze  prenda recortada -> atributos (categoría, color, estampado...) + embedding
POST /embed    texto           -> embedding para la búsqueda
GET  /health

La presentación es determinista: recortar, enderezar, centrar y escalar. No genera
píxeles, así que el color, el estampado y los logos son siempre los de la foto.
"""

import base64
import hmac
import io
import os
import threading

import numpy as np
import openvino as ov
from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image, ImageFilter, ImageOps
from pydantic import BaseModel, Field
from pymatting import estimate_foreground_ml
from scipy import ndimage
from skimage.color import rgb2lab
from tokenizers import Tokenizer

MODELS = os.environ.get("MODELS_DIR", "/models")
TOKEN = os.environ.get("VISION_TOKEN")

MAX_BYTES = 20 * 1024 * 1024
Image.MAX_IMAGE_PIXELS = 50_000_000
WORK_EDGE = 1600  # lado mayor con el que se trabaja
CANVAS = (1200, 1600)  # 3:4, como las tarjetas de la app
THUMB = (360, 480)
MAX_FILL = (0.94, 0.88)  # ancho y alto máximos de la prenda en el lienzo
MAX_AREA = 0.42  # superficie máxima: iguala el tamaño visual de prendas compactas y abiertas

# Sin /docs ni /openapi.json: no hay por qué describir la API a quien la encuentre.
app = FastAPI(title="woven-vision", docs_url=None, redoc_url=None, openapi_url=None)
# Una inferencia a la vez: así el pico de memoria no depende de cuántos llamen.
_lock = threading.Lock()


def _load(name: str, shapes: dict[str, list[int]]) -> ov.CompiledModel:
    core = ov.Core()
    model = core.read_model(f"{MODELS}/{name}")
    model.reshape(shapes)
    config = {"PERFORMANCE_HINT": "LATENCY"}
    if threads := os.environ.get("VISION_THREADS"):
        config["INFERENCE_NUM_THREADS"] = threads
    return core.compile_model(model, "CPU", config)


# --- Recorte ------------------------------------------------------------------

MEAN, STD = np.array([0.485, 0.456, 0.406]), np.array([0.229, 0.224, 0.225])
_segmenter = _load("ben3.onnx", {"input": [1, 3, 1024, 1024]})


def segment(image: Image.Image) -> np.ndarray:
    """Alfa 0..1 del sujeto, al tamaño de la foto."""
    small = np.asarray(image.resize((1024, 1024), Image.Resampling.LANCZOS), dtype=np.float32)
    tensor = ((small / 255 - MEAN) / STD).transpose(2, 0, 1)[None].astype(np.float32)
    alpha = np.clip(_segmenter(tensor)[0][0, 0], 0, 1)
    resized = Image.fromarray(alpha).resize(image.size, Image.Resampling.BILINEAR)
    return np.asarray(resized, dtype=np.float32)


def clean_alpha(alpha: np.ndarray) -> np.ndarray:
    """Quita el velo casi transparente y las motas sueltas. Conserva toda pieza de
    más del 8 % de la mayor: un par de zapatos son dos piezas."""
    alpha = np.clip((alpha - 0.06) / 0.88, 0, 1)
    labels, n = ndimage.label(alpha > 0.25)
    if n > 1:
        sizes = ndimage.sum_labels(np.ones_like(labels), labels, range(1, n + 1))
        keep = 1 + np.flatnonzero(sizes >= 0.08 * sizes.max())
        near = ndimage.binary_dilation(np.isin(labels, keep), iterations=3)
        alpha = np.where(near, alpha, 0)
    return alpha.astype(np.float32)


# --- Presentación -------------------------------------------------------------


def _mirror_iou(mask: Image.Image, angle: float) -> float:
    """Parecido de la silueta consigo misma reflejada, girada `angle` grados."""
    turned = np.asarray(mask.rotate(angle, expand=True)) > 127
    xs = np.flatnonzero(turned.any(0))
    ys = np.flatnonzero(turned.any(1))
    if len(xs) == 0:
        return 0.0
    box = turned[ys[0] : ys[-1] + 1, xs[0] : xs[-1] + 1]
    # El eje es el centro de masas: una manga abierta no lo desplaza tanto.
    center = int(round(np.average(np.arange(box.shape[1]), weights=box.sum(0))))
    half = max(center, box.shape[1] - center)
    padded = np.zeros((box.shape[0], 2 * half + 1), bool)
    padded[:, half - center : half - center + box.shape[1]] = box
    flipped = padded[:, ::-1]
    return float((padded & flipped).sum() / (padded | flipped).sum())


def upright_angle(alpha: np.ndarray) -> float:
    """Giro (±30°) que deja vertical el eje de simetría de la prenda; 0 si no está
    claro. La mayoría de la ropa es simétrica; si no lo es, mejor no tocarla."""
    h, w = alpha.shape
    scale = 200 / max(h, w)
    mask = Image.fromarray((alpha * 255).astype("uint8")).resize(
        (max(1, int(w * scale)), max(1, int(h * scale)))
    )
    scores = {a: _mirror_iou(mask, a) for a in range(-30, 31, 2)}
    best = max(scores, key=lambda a: scores[a])
    if scores[best] < 0.78 or scores[best] - scores[0] < 0.04:
        return 0.0
    fine = {best + d: _mirror_iou(mask, best + d) for d in (-1, -0.5, 0, 0.5, 1)}
    return float(max(fine, key=lambda a: fine[a]))


def present(image: Image.Image) -> tuple[Image.Image, float]:
    """Foto → prenda sola, derecha, centrada y a escala fija sobre transparente.
    Devuelve también qué parte de la foto ocupa la prenda."""
    image.thumbnail((WORK_EDGE, WORK_EDGE), Image.Resampling.LANCZOS)
    alpha = clean_alpha(segment(image))
    share = float((alpha > 0.5).mean())
    if share < 0.005:
        raise HTTPException(422, "empty_cutout")

    ys, xs = np.nonzero(alpha > 0.02)
    crop = np.s_[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    alpha = alpha[crop]
    rgb = np.asarray(image, dtype=np.float32)[crop] / 255
    # El borde lleva mezclado el color del fondo: se estima el de la prenda, y solo
    # se usa ahí. El interior queda idéntico a la foto.
    edge = (alpha > 0) & (alpha < 0.98)
    if edge.any():
        clean = estimate_foreground_ml(rgb.astype(np.float64), alpha.astype(np.float64))
        rgb = np.where(edge[..., None], clean, rgb)
    rgba = np.dstack([rgb, alpha])
    cutout = Image.fromarray((np.clip(rgba, 0, 1) * 255).round().astype("uint8"), "RGBA")

    angle = upright_angle(alpha)
    if angle:
        # En alfa premultiplicado, para que el giro no saque un halo oscuro.
        cutout = (
            cutout.convert("RGBa").rotate(angle, Image.Resampling.BICUBIC, expand=True).convert("RGBA")
        )
        cutout = cutout.crop(cutout.getchannel("A").point(lambda a: 255 * (a > 5)).getbbox())

    ratio = min(
        CANVAS[0] * MAX_FILL[0] / cutout.width,
        CANVAS[1] * MAX_FILL[1] / cutout.height,
        (CANVAS[0] * CANVAS[1] * MAX_AREA / float(alpha.sum())) ** 0.5,
    )
    size = (max(1, round(cutout.width * ratio)), max(1, round(cutout.height * ratio)))
    cutout = cutout.convert("RGBa").resize(size, Image.Resampling.LANCZOS).convert("RGBA")
    canvas = Image.new("RGBA", CANVAS)
    canvas.paste(cutout, ((CANVAS[0] - size[0]) // 2, (CANVAS[1] - size[1]) // 2))
    return canvas, share


def _webp(image: Image.Image, quality: int) -> str:
    buffer = io.BytesIO()
    image.save(buffer, "WEBP", quality=quality, alpha_quality=95, method=4)
    return base64.b64encode(buffer.getvalue()).decode()


# --- Atributos y embeddings (FashionSigLIP) ------------------------------------------

_vision = _load("siglip_vision.onnx", {"pixel_values": [1, 3, 224, 224]})
_text = _load("siglip_text.onnx", {"input_ids": [1, 64]})
_tokenizer = Tokenizer.from_file(f"{MODELS}/siglip_tokenizer.json")
_tokenizer.enable_truncation(64)
_tokenizer.enable_padding(length=64, pad_id=1)


def _unit(vectors: np.ndarray) -> np.ndarray:
    return vectors / np.linalg.norm(vectors, axis=-1, keepdims=True)


def embed_text(texts: list[str]) -> np.ndarray:
    rows = [np.array([_tokenizer.encode(t.lower()).ids], np.int64) for t in texts]
    return _unit(np.concatenate([_text(ids)["text_embeds"] for ids in rows]))


def embed_image(image: Image.Image) -> np.ndarray:
    """La prenda sobre blanco, en un cuadrado de 224."""
    square = Image.new("RGBA", (max(image.size),) * 2, "white")
    square.alpha_composite(
        image, ((square.width - image.width) // 2, (square.height - image.height) // 2)
    )
    pixels = np.asarray(square.convert("RGB").resize((224, 224), Image.Resampling.BICUBIC), np.float32)
    tensor = (pixels / 127.5 - 1).transpose(2, 0, 1)[None]
    return _unit(_vision(tensor)["image_embeds"])[0]


# valor -> descripciones en inglés. Los valores son los que guarda la base de datos.
LABELS: dict[str, dict[str, list[str]]] = {
    "category": {
        "Tops": ["t-shirt", "shirt", "blouse", "polo shirt", "sweater", "hoodie", "tank top", "long sleeve top"],
        "Bottoms": ["pair of trousers", "pair of jeans", "pair of shorts", "skirt", "pair of leggings"],
        "Outerwear": ["jacket", "coat", "blazer", "parka", "leather jacket", "raincoat"],
        "Dresses": ["dress", "jumpsuit"],
        "Footwear": ["pair of shoes", "pair of sneakers", "pair of boots", "pair of sandals", "shoe"],
        "Bags": ["handbag", "backpack", "tote bag"],
        "Accessories": ["hat", "cap", "scarf", "belt", "pair of sunglasses", "watch", "necktie", "piece of jewelry"],
    },
    "pattern": {
        "solid": ["a plain solid color garment"],
        "striped": ["a striped garment"],
        "checked": ["a plaid checked garment"],
        "floral": ["a garment with a floral print"],
        "graphic": ["a garment with a printed logo, text or picture"],
        "dotted": ["a polka dot garment"],
        "animal": ["a garment with an animal print"],
        "abstract": ["a garment with an abstract geometric or paisley pattern"],
    },
    "material": {
        "Cotton": ["a garment made of cotton jersey"],
        "Denim": ["a garment made of denim"],
        "Leather": ["a garment made of leather"],
        "Wool": ["a garment made of wool cloth"],
        "Knit": ["a knitted garment"],
        "Linen": ["a garment made of linen"],
        "Silk": ["a garment made of shiny silk satin"],
        "Suede": ["a garment made of suede"],
        "Synthetic": ["a garment made of nylon or polyester"],
        "Fleece": ["a garment made of fleece"],
        "Lace": ["a garment made of lace"],
        "Straw": ["an item made of woven straw"],
    },
    "season": {
        "summer": ["light summer clothing for hot weather"],
        "winter": ["warm thick winter clothing for cold weather"],
        "spring": ["light layer clothing for mild spring weather"],
        "fall": ["autumn clothing for cool weather"],
    },
    "style": {
        "casual": ["casual everyday clothing"],
        "formal": ["formal office business clothing"],
        "elegant": ["elegant evening party clothing"],
        "sporty": ["sportswear for training"],
        "streetwear": ["urban streetwear"],
        "bohemian": ["bohemian boho clothing"],
    },
}
ITEMS = [item for items in LABELS["category"].values() for item in items]
_label_vectors: dict[str, tuple[list[str], np.ndarray]] = {}
for _attribute, _values in LABELS.items():
    _flat = [(v, f"a photo of a {t}" if _attribute == "category" else t) for v, ts in _values.items() for t in ts]
    _label_vectors[_attribute] = ([v for v, _ in _flat], embed_text([t for _, t in _flat]))


def classify(vector: np.ndarray, attribute: str) -> list[tuple[str, float]]:
    """(valor, probabilidad) de mayor a menor. Cada valor puntúa por su mejor
    descripción: sumarlas favorecería a las categorías con más descripciones."""
    values, vectors = _label_vectors[attribute]
    best: dict[str, float] = {}
    for value, similarity in zip(values, vectors @ vector):
        best[value] = max(best.get(value, -1.0), float(similarity))
    logits = np.array(list(best.values())) * 100  # escala con la que se entrenó
    probabilities = np.exp(logits - logits.max())
    probabilities /= probabilities.sum()
    return sorted(zip(best, probabilities.tolist()), key=lambda item: -item[1])


# Colores de referencia (0014_reference_seed.sql) con los tonos reales que cubren.
# Incluye los apagados: sin ellos, casi todo lo poco saturado acababa en gris.
COLORS = {
    "Black": ["#101010", "#26262a"],
    "White": ["#ffffff", "#e4e4e6"],
    "Grey": ["#808080", "#a8a8aa", "#58585a"],
    "Navy": ["#1f2a44", "#2b3550"],
    "Blue": ["#2563eb", "#2f5f9e", "#3f5f85", "#5f7a90"],
    "Light Blue": ["#93c5fd", "#a9c0d8"],
    "Red": ["#dc2626", "#9b1c26"],
    "Pink": ["#ec4899", "#e8a7b0", "#d98a8f"],
    "Green": ["#16a34a", "#1f5a3a"],
    "Olive": ["#556b2f", "#6b6a45"],
    "Yellow": ["#eab308", "#f0d060"],
    "Orange": ["#ea580c", "#e88a4a"],
    "Brown": ["#6b4f3a", "#4a352a", "#8b6243", "#7a6a5e"],
    "Beige": ["#e8dcc4", "#cdb899", "#b5a68f"],
    "Purple": ["#7c3aed", "#5b3a78", "#8d7f95"],
}
_color_names = [name for name, tones in COLORS.items() for _ in tones]
_color_lab = rgb2lab(
    np.array([[[int(t[i : i + 2], 16) / 255 for i in (1, 3, 5)] for ts in COLORS.values() for t in ts]])
)[0]


def main_color(image: Image.Image) -> str:
    """Color de referencia que cubre más superficie de la prenda (sin IA)."""
    small = image.resize((120, 160), Image.Resampling.BOX)
    pixels = np.asarray(small, np.float32) / 255
    lab = rgb2lab(pixels[pixels[..., 3] > 0.9][:, :3][None])[0]
    if len(lab) == 0:
        return "Black"
    # La luz pesa menos que el tono: una arruga en sombra no cambia el color.
    weights = np.array([0.6, 1.0, 1.0])
    nearest = (((lab[:, None] - _color_lab[None]) * weights) ** 2).sum(-1).argmin(1)
    names, counts = np.unique(np.array(_color_names)[nearest], return_counts=True)
    return str(names[counts.argmax()])


# --- API ------------------------------------------------------------------------


def authorize(authorization: str | None = Header(None)) -> None:
    # Comparación en tiempo constante: el tiempo de respuesta no da pistas del token.
    expected = f"Bearer {TOKEN}".encode()
    if TOKEN and not hmac.compare_digest((authorization or "").encode(), expected):
        raise HTTPException(401, "unauthorized")


@app.middleware("http")
async def limit_body(request: Request, call_next):
    """Rechaza por su tamaño declarado, antes de leer nada (margen: el sobre multipart)."""
    size = request.headers.get("content-length", "")
    if request.method == "POST" and not (size.isdigit() and int(size) <= MAX_BYTES + 64 * 1024):
        return JSONResponse({"detail": "too_large"}, status_code=413)
    return await call_next(request)


def read_image(file: UploadFile) -> Image.Image:
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "too_large")
    try:
        image = Image.open(io.BytesIO(data), formats=["JPEG", "PNG", "WEBP"])
        image.load()
    except Exception as error:
        raise HTTPException(415, "bad_image") from error
    return ImageOps.exif_transpose(image)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/process", dependencies=[Depends(authorize)])
def process(file: UploadFile = File(...)) -> dict:
    image = read_image(file).convert("RGB")
    with _lock:
        canvas, share = present(image)
    thumb = canvas.convert("RGBa").resize(THUMB, Image.Resampling.LANCZOS).convert("RGBA")
    return {
        "image": _webp(canvas, 90),
        "thumb": _webp(thumb.filter(ImageFilter.UnsharpMask(0.6, 40, 2)), 82),
        "width": CANVAS[0],
        "height": CANVAS[1],
        "subject_share": round(share, 4),
    }


@app.post("/analyze", dependencies=[Depends(authorize)])
def analyze(file: UploadFile = File(...)) -> dict:
    image = read_image(file).convert("RGBA")
    with _lock:
        vector = embed_image(image)
    ranked = {attribute: classify(vector, attribute) for attribute in LABELS}
    top = {attribute: values[0] for attribute, values in ranked.items()}
    # Tipo concreto dentro de la categoría ("shirt"), para proponer un nombre.
    categories, vectors = _label_vectors["category"]
    closeness = np.where(np.array(categories) == top["category"][0], vectors @ vector, -1)
    return {
        "item": ITEMS[int(closeness.argmax())],
        "category": top["category"][0],
        "color": main_color(image),
        "pattern": top["pattern"][0],
        "material": top["material"][0],
        "season": top["season"][0],
        "style": top["style"][0],
        "confidence": {attribute: round(p, 3) for attribute, (_, p) in top.items()},
        "embedding": [round(float(x), 6) for x in vector],
    }


class TextInput(BaseModel):
    text: str = Field(min_length=1, max_length=200)


@app.post("/embed", dependencies=[Depends(authorize)])
def embed(body: TextInput) -> dict:
    with _lock:
        vector = embed_text([body.text])[0]
    return {"embedding": [round(float(x), 6) for x in vector]}
