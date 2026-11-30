# INTIOSS AI Visualizer Studio — Known Limitations & Architectural Boundaries

1. **Deterministic Local CV vs Cloud Foundation Models**:
   - Without external GPU inference keys configured, automatic segmentation uses gradient/luminance heuristics plus interactive Smart Wand, Polygon, Brush, Eraser, and 4-Corner Perspective Quad alignment rather than server-side SAM/Mask2Former segmentation. External provider readiness is surfaced transparently via `/admin/visualizer`.
2. **Ephemeral File Store on Serverless Instances**:
   - `/tmp/intioss-visualizer-store.json` persists QR sessions, shared links, and server project records across warm requests on a running Node server. For multi-region stateless scale across ephemeral containers, swap `lib/visualizer/serverStore.ts` to PostgreSQL / Redis while keeping the identical REST API contract.
3. **Material Pricing & Slab Availability**:
   - In accordance with catalog integrity rules, neither estimator calculations nor the grounded assistant invent INR/USD stone prices or live factory slab lot counts. All estimates output slab area/count assumptions and connect directly to INTIOSS quotation & Silvassa private viewing booking.
4. **Offline Build Font Constraint**:
   - Next.js `next/font/google` (`EB Garamond`, etc.) fetches fonts over HTTPS during `next build`. Sandboxed offline build environments without egress require internet access or cached `.next` font artifacts.
