"""
Phase 05 Color Management Pipeline (Strict Material Lock).
Inspects ICC profiles and EXIF orientation, converts to sRGB cleanly when ICC is present,
and NEVER applies auto white balance, CLAHE, saturation, contrast, or sharpening.
"""

from __future__ import annotations

import io
from PIL import Image, ImageCms, ImageOps


def load_color_managed_rgb(raw_bytes: bytes) -> tuple[Image.Image, str, bool]:
    """
    Loads an immutable RGB PIL image with EXIF orientation normalized and ICC profile
    handled deterministically into sRGB.
    Returns (rgb_image, color_space_description, has_transparency_alpha).
    """
    with Image.open(io.BytesIO(raw_bytes)) as src:
        has_alpha = src.mode in ("RGBA", "LA", "PA") or (
            src.mode == "P" and "transparency" in src.info
        )
        icc_bytes = src.info.get("icc_profile")
        normalized = ImageOps.exif_transpose(src)

        if normalized.mode != "RGB":
            if has_alpha:
                # Composite against neutral check only for alpha inspection; caller handles opacity check
                rgba = normalized.convert("RGBA")
                alpha_arr = rgba.getchannel("A")
                if alpha_arr.getextrema()[0] < 250:
                    rgb = rgba.convert("RGB")
                else:
                    has_alpha = False
                    rgb = rgba.convert("RGB")
            else:
                rgb = normalized.convert("RGB")
        else:
            rgb = normalized.copy()

        color_space = "sRGB (untagged_assumed)"
        if icc_bytes:
            try:
                src_profile = ImageCms.ImageCmsProfile(io.BytesIO(icc_bytes))
                srgb_profile = ImageCms.createProfile("sRGB")
                rgb = ImageCms.profileToProfile(rgb, src_profile, srgb_profile, outputMode="RGB")
                color_space = "sRGB (converted_from_embedded_icc)"
            except Exception:
                color_space = "sRGB (icc_unreadable_assumed_srgb)"

        return (rgb, color_space, has_alpha)
