# INTIOSS AI Visualizer — Commercial Model License Register

**Audit Date**: 2026-12-04  
**Scope**: Commercial deployment suitability for INTIOSS Luxury Surfaces (for-profit commercial architectural visualization).

---

## 1. Candidate Evaluation Matrix

| Candidate | Checkpoint ID | Code License | Weight / Dataset License | Commercial Permission | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Grounding DINO Tiny** | `IDEA-Research/grounding-dino-tiny` | Apache-2.0 | Apache-2.0 (Open-vocabulary grounded detection) | **Permitted** (with Apache-2.0 notice) | **APPROVED (Detector)** |
| **SAM 2.1 Hiera Tiny** | `facebook/sam2.1-hiera-tiny` | Apache-2.0 | Apache-2.0 (SA-V / SA-1B permissive release) | **Permitted** (with Apache-2.0 notice) | **APPROVED (Mask Generator)** |
| **Depth Anything V2 Small** | `depth-anything/Depth-Anything-V2-Small-hf` | Apache-2.0 | Apache-2.0 (HF rev `5426e4f0f36572d16453bbda7a8389317b1bef99`, safetensors) | **Permitted** (with Apache-2.0 notice) | **APPROVED (Phase 04 Depth Estimator)** |
| **SegFormer (ADE20K)** | `nvidia/segformer-b0-finetuned-ade-512-512` | NVIDIA Source Code License-NC | Non-Commercial + ADE20K image restrictions | **Prohibited** for commercial production | **BLOCKED** |
| **Mask2Former (ADE20K)** | `facebook/mask2former-swin-tiny-ade-semantic` | MIT | Tagged `other` on HF; trained on ADE20K (non-commercial raw images) | Unresolved / ADE20K commercial restriction | **BLOCKED** |
| **OneFormer (ADE20K)** | `shi-labs/oneformer_ade20k_swin_tiny` | MIT | Trained on ADE20K (non-commercial raw images) | Unresolved / ADE20K commercial restriction | **BLOCKED** |

---

## 2. Selected Phase 02 Architecture (100% Apache-2.0)

**Selected Pipeline**: `IDEA-Research/grounding-dino-tiny` (Open-Vocabulary Architectural & Object Detector) → `facebook/sam2.1-hiera-tiny` (Prompted Pixel-Level Mask Generator).

### Selection Rationale
1. **Commercial Compliance**: Both `IDEA-Research/grounding-dino-tiny` and `facebook/sam2.1-hiera-tiny` are officially released under **Apache-2.0**, permitting commercial use, modification, and hosting without ADE20K or NVIDIA-NC restrictions.
2. **Architectural & Foreground Coverage**: Open-vocabulary text prompts allow targeted detection of `floor`, `wall`, `exterior wall`, `ceiling`, `sky`, `window`, `door`, `countertop`, `table top`, `rug`, `sofa`, `chair`, `table`, `cabinet`, `plant`, `tree`, `railing`, `glass`, and `water`.
3. **Pixel-Level Precision**: Grounding DINO boxes are passed as internal box prompts to SAM 2.1 Hiera Tiny to produce pixel-accurate binary masks rather than coarse bounding boxes.
4. **CPU Compatibility**: Tiny variants (~690 MB + ~156 MB safetensors) fit comfortably within the 15.4 GB RAM CPU-only development machine and scale cleanly to GPU in production.

### Attribution & Distribution Requirements
- Retain Apache-2.0 copyright notices and license text for both `IDEA-Research/GroundingDINO` and `facebookresearch/sam2`.
- Do not bundle model weights into the Git repository (`.gitignore` excludes `models/` and cache directories).
- `trust_remote_code=False` enforced on all Hugging Face model loads.
