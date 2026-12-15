"""Leitura do nome da carta por OCR (o RapidOCR só é carregado no primeiro uso)."""

import io
from functools import cache

import numpy as np
from PIL import Image, ImageOps


@cache
def _engine():
    from rapidocr_onnxruntime import RapidOCR

    return RapidOCR()


def read_lines(data: bytes) -> list[str]:
    """Linhas de texto da foto, de cima para baixo."""
    image = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    image.thumbnail((1400, 1400))
    result, _ = _engine()(np.array(image))
    if not result:
        return []
    result.sort(key=lambda item: item[0][0][1])
    return [item[1].strip() for item in result]
