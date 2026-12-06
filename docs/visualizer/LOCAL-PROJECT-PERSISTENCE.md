# INTIOSS AI Visualizer — Local Project Persistence

## 1. Zero-Cost Local Filesystem Persistence
Phase 11 uses local filesystem storage without requiring external Supabase or cloud object storage subscriptions:
- **Next.js Project Store**: `app/api/visualizer/projects/route.ts` and `app/api/visualizer/projects/[id]/route.ts` persist `VisualizerProject` records scoped by `x-owner-token` (`ownerToken` ownership check on `GET`, `PATCH`, and `DELETE`).
- **Python CV Trusted Asset Registry**: `services/computer-vision/app/services/trusted_assets.py` stores original images, segmentation masks, geometry homographies (`H_p2i`, `H_i2p`), and rendered assets scoped by `projectId` in `.asset_registry/`.

## 2. Customer Studio Lifecycle
1. **Create / Open**: `/ai-visualizer/studio/new` initializes a project and persists it locally.
2. **Analyze & Render**: Scene analysis and trusted renderings are cached by `projectId`, `useCase`, `surfaceId`, and `geometryId`.
3. **Modify / Switch Surfaces**: Multi-surface applications (such as Bathroom Floor and Wall) map each UI surface to its corresponding backend `surfaceId` and `geometryId`.
4. **Export**: Customers can download lossless PNG or genuine JPEG renders directly from the Studio.
5. **Delete**: Deleting a project via `DELETE /api/visualizer/projects/[id]` enforces `ownerToken` verification and removes the stored project record.
