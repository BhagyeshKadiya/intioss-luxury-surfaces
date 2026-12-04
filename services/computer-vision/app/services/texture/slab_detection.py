"""
Phase 05 Slab Detection & Segmentation using Grounding DINO + SAM 2.1.
Distinguishes full/partial stone slab photographs from installed architectural rooms,
excludes warehouse stands/supports/floors, and preserves high-contrast marble veins.
"""

from __future__ import annotations

from dataclasses import dataclass
import cv2
import numpy as np
from PIL import Image

from app.core.config import Settings
from app.services.segmentation.grounded_sam2_provider import segmentation_provider
from app.services.segmentation.mask_utils import subtract_protected_masks

SLAB_TARGET_TERMS = ("slab", "stone", "marble", "quartzite", "granite", "panel")
STAND_BG_TERMS = ("stand", "support", "wood", "metal", "rack", "floor", "wall", "person", "label")
ROOM_DISQUALIFY_TERMS = ("sofa", "bed", "dining", "bathtub", "toilet", "sink", "chair", "kitchen")


@dataclass
class SlabDetectionResult:
    source_asset_type: str
    slab_mask: np.ndarray
    stand_bg_mask: np.ndarray
    confidence: float
    detected_boxes: list[dict]
    is_installed_room: bool
    warnings: list[str]


def detect_stone_slab(
    rgb_img: Image.Image,
    settings: Settings,
) -> SlabDetectionResult:
    """
    Runs Grounding DINO + SAM 2.1 on the source image to locate the primary stone slab,
    exclude stands/backgrounds, and reject installed room scenes.
    """
    import torch

    segmentation_provider.load_model(settings)
    orig_w, orig_h = rgb_img.size

    max_edge = 1024
    long_edge = max(orig_w, orig_h)
    if long_edge > max_edge:
        scale = max_edge / long_edge
        in_w, in_h = max(64, round(orig_w * scale)), max(64, round(orig_h * scale))
        infer_img = rgb_img.resize((in_w, in_h), Image.Resampling.LANCZOS)
    else:
        in_w, in_h = orig_w, orig_h
        infer_img = rgb_img

    prompt = (
        "marble slab. natural stone slab. stone panel. metal stand. "
        "wooden support. warehouse floor. sofa. bed. dining table. chair. bathtub. toilet."
    )

    with segmentation_provider._infer_lock, torch.inference_mode():
        det_inputs = segmentation_provider._detector_processor(
            images=infer_img, text=prompt, return_tensors="pt"
        ).to(settings.segmentation_device)
        det_outputs = segmentation_provider._detector_model(**det_inputs)
        det_res = segmentation_provider._detector_processor.post_process_grounded_object_detection(
            det_outputs,
            det_inputs.input_ids,
            threshold=0.23,
            text_threshold=0.21,
            target_sizes=[(in_h, in_w)],
        )[0]

        boxes = det_res["boxes"].cpu().numpy()
        scores = det_res["scores"].cpu().numpy()
        labels = det_res.get("text_labels") or det_res.get("labels") or []

        detected_boxes = [
            {
                "label": str(labels[i]),
                "score": round(float(scores[i]), 4),
                "box": [round(float(v), 2) for v in boxes[i].tolist()],
            }
            for i in range(len(boxes))
        ]

        if len(boxes) == 0:
            # Clean tightly-cropped studio slab fallback check (only if no room/stand detected)
            blank = np.zeros((orig_h, orig_w), dtype=np.uint8)
            return SlabDetectionResult(
                source_asset_type="unsupported_asset",
                slab_mask=blank,
                stand_bg_mask=blank,
                confidence=0.0,
                detected_boxes=[],
                is_installed_room=False,
                warnings=["NO_SLAB_DETECTED"],
            )

        img_inputs = segmentation_provider._sam_processor(
            images=infer_img, return_tensors="pt"
        ).to(settings.segmentation_device)
        embeddings = segmentation_provider._sam_model.get_image_embeddings(img_inputs["pixel_values"])
        box_inputs = segmentation_provider._sam_processor(
            input_boxes=[boxes.tolist()],
            original_sizes=img_inputs["original_sizes"],
            return_tensors="pt",
        ).to(settings.segmentation_device)
        sam_out = segmentation_provider._sam_model(
            image_embeddings=embeddings,
            input_boxes=box_inputs["input_boxes"],
            multimask_output=True,
        )
        sam_masks = segmentation_provider._sam_processor.post_process_masks(
            sam_out.pred_masks.cpu(), img_inputs["original_sizes"]
        )[0]
        iou_scores = sam_out.iou_scores.cpu().numpy()[0]

    room_hits = 0
    stand_infer = np.zeros((in_h, in_w), dtype=np.uint8)
    slab_cands: list[tuple[float, np.ndarray]] = []

    for idx, raw_lbl in enumerate(labels):
        lbl = str(raw_lbl).strip().lower()
        conf = float(scores[idx])
        best_k = int(np.argmax(iou_scores[idx])) if iou_scores.ndim > 1 else 0
        m_inf = (sam_masks[idx, best_k].numpy() > 0).astype(np.uint8) * 255

        has_slab_phrase = any(t in lbl for t in ("slab", "stone panel", "marble", "quartzite"))
        has_room_phrase = any(t in lbl for t in ROOM_DISQUALIFY_TERMS)
        has_stand_phrase = any(t in lbl for t in STAND_BG_TERMS)

        if has_room_phrase and not has_slab_phrase and conf >= 0.28:
            room_hits += 1
            stand_infer = np.maximum(stand_infer, m_inf)
        elif has_stand_phrase and not has_slab_phrase:
            stand_infer = np.maximum(stand_infer, m_inf)
        elif any(t in lbl for t in SLAB_TARGET_TERMS):
            area_r = float((m_inf > 0).sum()) / max(1, in_w * in_h)
            if area_r >= 0.08:
                slab_cands.append((conf * 0.6 + area_r * 0.4, m_inf))

    def _upsample(m: np.ndarray) -> np.ndarray:
        if (in_w, in_h) == (orig_w, orig_h):
            return m
        return np.array(Image.fromarray(m, mode="L").resize((orig_w, orig_h), Image.Resampling.NEAREST))

    stand_orig = _upsample(stand_infer)

    if room_hits >= 1 and not slab_cands:
        return SlabDetectionResult(
            source_asset_type="installed_architectural_photograph",
            slab_mask=np.zeros((orig_h, orig_w), dtype=np.uint8),
            stand_bg_mask=stand_orig,
            confidence=0.0,
            detected_boxes=detected_boxes,
            is_installed_room=True,
            warnings=["INSTALLED_ROOM_NOT_SLAB"],
        )

    if room_hits >= 2:
        return SlabDetectionResult(
            source_asset_type="installed_architectural_photograph",
            slab_mask=np.zeros((orig_h, orig_w), dtype=np.uint8),
            stand_bg_mask=stand_orig,
            confidence=0.0,
            detected_boxes=detected_boxes,
            is_installed_room=True,
            warnings=["INSTALLED_ROOM_NOT_SLAB"],
        )

    if not slab_cands:
        return SlabDetectionResult(
            source_asset_type="unsupported_asset",
            slab_mask=np.zeros((orig_h, orig_w), dtype=np.uint8),
            stand_bg_mask=stand_orig,
            confidence=0.0,
            detected_boxes=detected_boxes,
            is_installed_room=False,
            warnings=["NO_SLAB_CANDIDATE"],
        )

    slab_cands.sort(key=lambda x: x[0], reverse=True)
    best_score, best_slab_inf = slab_cands[0]

    # Heal tiny dark-vein pinholes inside slab without expanding over stands
    k3 = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    healed_inf = cv2.morphologyEx(best_slab_inf, cv2.MORPH_CLOSE, k3, iterations=1)
    slab_orig = subtract_protected_masks(_upsample(healed_inf), stand_orig)

    area_ratio = float((slab_orig > 0).sum()) / max(1, orig_w * orig_h)
    src_type = "rectified_slab_photograph" if area_ratio >= 0.88 else "full_slab_photograph"
    return SlabDetectionResult(
        source_asset_type=src_type,
        slab_mask=slab_orig,
        stand_bg_mask=stand_orig,
        confidence=round(min(1.0, best_score), 4),
        detected_boxes=detected_boxes,
        is_installed_room=False,
        warnings=[],
    )
