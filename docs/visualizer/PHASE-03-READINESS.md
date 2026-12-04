# INTIOSS AI Visualizer — Phase 03 Readiness

## Phase 02 Outcomes
- Commercially approved Apache-2.0 pipeline (`IDEA-Research/grounding-dino-tiny` + `facebook/sam2.1-hiera-tiny`) operational on CPU (~22–24s warm/cold per image, ~84–120ms cache hit, ~1.08 GB peak RAM).
- Floors with dramatic veins (`statuario-living`, `terrace-exterior`) achieved `99.29%` and `92.42%` recall with clean furniture/sky/railing exclusion.

## Phase 03 Priorities (Mask Refinement & Edge Precision)
1. **High-Contrast Veined Wall Completion**: Add multi-point interior sampling inside Grounding DINO wall boxes so SAM 2.1 does not split high-contrast bookmatched/veined walls (`panda-bedroom-wall` IoU `0.5603` -> target `>= 0.85`).
2. **Fine-Edge Refinement**: Refine thin furniture legs, chair rungs, and glass railings around floor boundaries.
3. **Production Hosting**: Plan GPU worker deployment (`~1–2s` inference vs `~24s` on 4-core CPU).
