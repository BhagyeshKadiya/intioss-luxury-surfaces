# INTIOSS AI Visualizer Studio — Data & Persistence Model

## 1. Single Source of Truth (Stone Catalog)
- **Authoritative File**: `data/products.ts` (`PRODUCTS`, 21+ verified natural stones).
- **Bridge Layer**: `lib/visualizer/catalogBridge.ts` enriches `StoneProduct` at runtime into `CatalogStoneExtended` (`widthMm`, `heightMm`, `thicknessMm[]`, `shade`, `bookmatchAvailable`) using deterministic regex parsing of `specs.dimensions`. No duplicate product file or fabricated pricing is introduced.

## 2. Client Storage (`localStorage`)
- `intioss_vis_owner_token`: Anonymous guest workspace identifier.
- `intioss_vis_projects`: Saved visualizer projects (trimmed to latest 20 projects and 8 version snapshots per project). Surface pixel masks (`Uint8ClampedArray`) remain in `masksRef` memory during editing and are reconstructed from vector `polygon`/`quad` coordinates on reload so quota stays well within browser limits.
- `intioss_vis_fav_stones`, `intioss_vis_fav_spaces`, `intioss_vis_recent_stones`: User shortlist and recent history.
- `intioss_vis_custom_stones`: Temporary session customer-provided stone slabs flagged `isCustomerProvided: true`.

## 3. Server Runtime Store (`lib/visualizer/serverStore.ts`)
- Persists `projects`, `shares`, `qrSessions`, `renderJobs`, `analytics`, and `leads` in `globalThis` + `/tmp/intioss-visualizer-store.json`.
- Designed cleanly for local & serverless warm instances without requiring external database credentials while remaining ready to swap to Postgres/Supabase/Prisma if added later.
