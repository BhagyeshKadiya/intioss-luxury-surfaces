# Precision Rendering Architecture

```
Immutable Original Room (I)
  ├── Semantic Surface Detection & SAM 2.1 Refinement ──► Target Floor Mask (T), Protected Mask (P)
  ├── Depth Anything V2 Small + RANSAC Plane Fit ───────► Full float64 H_i2p, H_p2i
  └── Approved Phase 05/06 Prepared Stone Texture (R_tex)
          │
          ▼
  Effective Mask M = T − P  ──► Per-Pixel Inverse Perspective Mapping [x_p, y_p, w] = H_i2p × [x+0.5, y+0.5, 1]
          │
          ▼
  Plane-Space Layout, Scale & Rotation ──► Chunked cv2.remap (bicubic_mip) ──► Warped Stone (R)
          │
          ▼
  Opaque Compositor: O = I × (1 − M) + R × M  (Unlit, 1px boundary AA, Hard-Mask Retained)
          │
          ▼
  Render Validation (Coverage from Valid Projection Map + Measured Diff Leakage) ──► PrivateRenderStore
```
