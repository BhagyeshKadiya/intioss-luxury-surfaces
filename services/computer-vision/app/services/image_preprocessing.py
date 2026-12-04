import io
import os
import tempfile
from dataclasses import dataclass
from PIL import Image, ImageOps, UnidentifiedImageError

from ..core.config import Settings
from ..core.errors import CVServiceError, ErrorCode

SUPPORTED_FORMATS = {"JPEG", "PNG", "WEBP"}


@dataclass(frozen=True)
class AnalyzedImageResult:
    width: int
    height: int
    format_name: str
    aspect_ratio: float
    orientation_normalized: bool
    file_size_bytes: int
    megapixels: float
    preview_width: int
    preview_height: int
    original_preserved: bool


def _detect_magic_format(raw: bytes) -> str | None:
    if len(raw) < 12:
        return None
    if raw[:3] == b"\xff\xd8\xff":
        return "JPEG"
    if raw[:8] == b"\x89PNG\r\n\x1a\n":
        return "PNG"
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "WEBP"
    return None


def analyze_and_preprocess_image(raw_bytes: bytes, settings: Settings) -> AnalyzedImageResult:
    """
    Module A — Image Validation & Preprocessing.
    Validates magic bytes, size limits, pixel limits, decodes safely, normalizes EXIF orientation,
    computes aspect-ratio-preserving preview bounds, and cleans up any temporary buffer/files.
    Never modifies or distorts the original image.
    """
    if not raw_bytes:
        raise CVServiceError(ErrorCode.INVALID_IMAGE, "Uploaded file is empty.", status_code=400)

    file_size = len(raw_bytes)
    if file_size > settings.max_upload_bytes:
        raise CVServiceError(
            ErrorCode.IMAGE_TOO_LARGE,
            f"Image exceeds maximum allowed upload size ({settings.max_upload_bytes // (1024 * 1024)} MB).",
            status_code=413,
        )

    magic_fmt = _detect_magic_format(raw_bytes)
    if magic_fmt not in SUPPORTED_FORMATS:
        raise CVServiceError(
            ErrorCode.UNSUPPORTED_FORMAT,
            "Unsupported image format. Only JPEG, PNG, and WebP are accepted.",
            status_code=415,
        )

    # Guard against Pillow decompression bombs while enforcing our configured pixel cap
    Image.MAX_IMAGE_PIXELS = settings.max_decoded_pixels

    temp_path: str | None = None
    try:
        # Use a scoped temporary file on disk to ensure safe decoding & explicit resource cleanup
        fd, temp_path = tempfile.mkstemp(prefix="intioss_cv_", suffix=f".{magic_fmt.lower()}")
        try:
            os.write(fd, raw_bytes)
        finally:
            os.close(fd)

        with Image.open(temp_path) as img:
            img.verify()

        with Image.open(temp_path) as img:
            fmt = (img.format or "").upper()
            if fmt not in SUPPORTED_FORMATS:
                raise CVServiceError(
                    ErrorCode.UNSUPPORTED_FORMAT,
                    "Decoded image format is not supported.",
                    status_code=415,
                )

            exif = img.getexif()
            orientation_tag = exif.get(274, 1) if exif else 1
            orientation_normalized = orientation_tag != 1

            normalized = ImageOps.exif_transpose(img)
            if normalized.mode != "RGB":
                normalized = normalized.convert("RGB")

            w, h = normalized.size
            if w <= 0 or h <= 0:
                raise CVServiceError(
                    ErrorCode.INVALID_IMAGE,
                    "Image dimensions must be positive.",
                    status_code=400,
                )

            total_pixels = w * h
            if total_pixels > settings.max_decoded_pixels:
                raise CVServiceError(
                    ErrorCode.IMAGE_TOO_LARGE,
                    "Decoded image pixel count exceeds configured limit.",
                    status_code=413,
                )

            long_edge = max(w, h)
            max_edge = settings.preview_max_long_edge
            if long_edge > max_edge:
                scale = max_edge / long_edge
                preview_w = max(1, round(w * scale))
                preview_h = max(1, round(h * scale))
                # Verify preview resize succeeds cleanly without distorting aspect ratio
                _ = normalized.resize((preview_w, preview_h), Image.Resampling.LANCZOS)
            else:
                preview_w, preview_h = w, h

            # Verify JPEG/RGB serialization readiness in memory
            buf = io.BytesIO()
            normalized.save(buf, format="PNG")
            buf.close()

            return AnalyzedImageResult(
                width=w,
                height=h,
                format_name=fmt,
                aspect_ratio=round(w / h, 4),
                orientation_normalized=orientation_normalized,
                file_size_bytes=file_size,
                megapixels=round(total_pixels / 1_000_000, 3),
                preview_width=preview_w,
                preview_height=preview_h,
                original_preserved=True,
            )
    except CVServiceError:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError):
        raise CVServiceError(
            ErrorCode.IMAGE_DECODE_FAILED,
            "Failed to decode image. The file may be corrupted or truncated.",
            status_code=400,
        )
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except OSError:
                pass
