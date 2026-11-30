# INTIOSS AI Visualizer Studio — REST API Reference

All endpoints live under `/api/visualizer/*`.

| Endpoint | Method(s) | Purpose & Validation |
|---|---|---|
| `/api/visualizer/uploads/validate` | `POST` | Validates image uploads via magic-byte header inspection (`JPEG`, `PNG`, `WebP`) and size limit (`VISUALIZER_MAX_UPLOAD_MB`, default `25 MB`). |
| `/api/visualizer/qr/session` | `POST` | Creates a short-lived QR upload token (15-minute expiry) and encodes the mobile upload URL. |
| `/api/visualizer/qr/session/[token]` | `GET`, `POST`, `DELETE` | Polls session status (`pending`, `uploaded`, `expired`, `cancelled`), uploads camera photo with magic-byte validation, or cancels session. |
| `/api/visualizer/spaces` | `GET` | Filters curated architectural spaces (`category`, `environment`, `roomSize`, `q`). |
| `/api/visualizer/stones` | `GET` | Exposes verified extended catalog (`data/products.ts` + parsed `widthMm`, `heightMm`, `shade`, `bookmatchAvailable`) with search, category, shade, bookmatch filters. |
| `/api/visualizer/surfaces/detect` | `POST` | Returns available surface preset guidance and reports provider mode (`cloud-ai` vs `local-cv`). |
| `/api/visualizer/projects` | `GET`, `POST` | Lists projects by `ownerToken` and persists visualizer project definitions. |
| `/api/visualizer/projects/[id]` | `GET`, `PATCH`, `DELETE` | Retrieves, updates, renames, or deletes a saved project. |
| `/api/visualizer/share` | `POST` | Generates a cryptographically random share token (`generateSecureToken`) linking original and rendered URLs plus surface schedule. |
| `/api/visualizer/share/[token]` | `GET`, `DELETE` | Loads a shared concept (`410 Gone` if revoked) or revokes the link. |
| `/api/visualizer/estimate` | `POST` | Zod-validated server wrapper over `calculateStoneEstimate()` returning transparent slab/wastage/openings calculations. |
| `/api/visualizer/enquiry` | `POST` | Zod-validated visualizer quotation / private viewing / CAD export enquiry endpoint storing lead metadata cleanly. |
| `/api/visualizer/assistant` | `POST` | Executes grounded RAG retrieval (`runGroundedStoneAssistant`) over verified INTIOSS catalog and FAQ records. |
| `/api/visualizer/analytics` | `POST` | Records anonymized studio funnel events (uploads, renders, bookmatch toggles, estimates, enquiries). |
| `/api/visualizer/admin/overview` | `GET` | Protected by `verifyAdminAccess(x-admin-key)` using timing-safe comparison; fails closed (`503`) if `VISUALIZER_ADMIN_KEY` is unset, `401` if invalid. |
