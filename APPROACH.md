# Approach

Built as a single Next.js (App Router, TypeScript) project: one client page for upload/display, one API route for processing. Kept minimal — no database, no auth — since the task is stateless: upload → extract → summarize → display.

**Upload:** `react-dropzone` for drag-and-drop and click-to-browse, with client-side type/size checks.

**Extraction:** dispatched by MIME type — `pdf-parse` (built on `pdfjs-dist`) for native PDF text, `tesseract.js` (in-process WASM) for OCR on images.

**Summarization:** extracted text goes to Claude (`claude-opus-5`) with a length-aware prompt (short/medium/long) returning a summary plus key points, parsed and rendered separately.

**Deployment:** Netlify via `@netlify/plugin-nextjs`. The main obstacle was Next's serverless bundle tracer: `pdf-parse` and `tesseract.js` both load files through dynamic `require()`s that static tracing misses, so they were silently pruned from the deployed function and crashed at runtime despite a clean local build. Fixed with `outputFileTracingIncludes` in `next.config.ts` to force those files in, and `outputFileTracingExcludes` to drop unused `sharp` binaries.

**Testing:** verified both extraction paths and the UI (loading state, error handling, mobile layout) against the live deployment, not just locally — the tracing bug only surfaced in production.
