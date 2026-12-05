# Private Storage & PostgreSQL Schema (`supabase/migrations/20261205_phase08_visualizer.sql`)

## Database Tables (RLS Enabled)
1. `visualizer_projects`: Project ownership (`guest_session_id`, optional `owner_user_id`).
2. `visualizer_assets`: Original images and binary masks with `sha256_hash` and dimensions.
3. `visualizer_surfaces`: Detected surface types, `floor_detected`, `coverage_ratio`, `confidence`.
4. `visualizer_geometry`: Versioned `payload` JSONB and `geometry_confidence`.
5. `visualizer_jobs`: Async job status, stage, progress, `duration_ms`, and sanitized error codes.
6. `visualizer_renderings`: Trusted render metadata, `render_report`, and storage path.
7. `visualizer_material_assignments`: Active stone, finish, rotation, and scale per surface.
8. `visualizer_texture_versions`: Canonical catalog texture hashes and warnings.
9. `visualizer_usage_events`: Telemetry and `estimated_cost_usd` tracking.

## Private Storage Buckets
Three non-public buckets are provisioned (`public = false`):
- `visualizer-private-assets`
- `visualizer-private-renders`
- `visualizer-canonical-textures`

Anonymous public access is denied by Row Level Security; server-side Next.js/worker routes use `SUPABASE_SERVICE_ROLE_KEY` exclusively on the backend.
