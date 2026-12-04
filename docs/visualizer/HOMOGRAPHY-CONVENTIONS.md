# INTIOSS Phase 04 Homography & Coordinate Conventions

- **Image Coordinates**: Top-left origin `(0, 0)`, `+x` right (`0..width-1`), `+y` down (`0..height-1`). Normalized coordinates in `[0.0, 1.0]`.
- **Plane-to-Image Homography (`H_plane_to_image`, `3x3`)**:
  - Derived from the 3D plane normal `n_hat` (from inverse-depth slope `(a_px*fx, b_px*fy, nz)`) and orthonormal plane basis `(u_axis, v_axis)` anchored at `P0`: `H_p2i = K @ [u_axis, v_axis, P0]`.
  - Forward projection: `[x*w_i, y*w_i, w_i]^T = H_p2i @ [u, v, 1]^T`.
  - Inverse projection: `[u*w_p, v*w_p, w_p]^T = H_i2p @ [x, y, 1]^T`, where `H_i2p = inv(H_p2i)`.
- **Validation**: Requires `np.isfinite`, `abs(det) > 1e-8`, `cond(H_p2i) < 1e6`, `min |w_p| > 1e-5`, and round-trip error `< 0.5 px`.
- **Separation of Responsibilities**: `effective_mask` defines *where* material appears; `H_i2p` defines *how* plane coordinates `(u, v)` map across all pixels inside `effective_mask` (including disconnected floor regions behind furniture).
