# Document Summary Assistant

Upload a PDF or a scanned image and get an AI-generated summary with key points — built for the Document Summary Assistant technical assessment.

## Features

- **Upload**: drag-and-drop or file picker, for PDFs and images (PNG/JPG/WEBP)
- **Text extraction**: native PDF text parsing (`pdf-parse`), OCR for images (`tesseract.js`)
- **Summarization**: Claude (Anthropic API) generates a summary + key points, with a short/medium/long length toggle
- **UX**: loading state during processing, inline error handling, mobile-responsive layout

## Tech stack

Next.js 16 (App Router, TypeScript) · Tailwind CSS · `pdf-parse` · `tesseract.js` · `@anthropic-ai/sdk` (`claude-opus-5`)

## Approach

The app is a single Next.js project: a client page (`src/app/page.tsx`) posts the uploaded file to one API route (`src/app/api/summarize/route.ts`), which runs server-side on Node. The route picks an extraction strategy by MIME type — `pdf-parse` for PDFs, `tesseract.js` OCR for images — then sends the extracted text to Claude with a length-aware prompt that returns a structured summary + key-points list. Kept intentionally to one call, one route, no database: the task is stateless (upload → extract → summarize → display), so anything more would be unused machinery within the assessment's time budget.

## Local setup

```bash
npm install
cp .env.local.example .env.local
# then edit .env.local and add your key:
# ANTHROPIC_API_KEY=sk-ant-...
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Get an API key from the [Anthropic Console](https://console.anthropic.com/) (free-tier credits available for new accounts).

## Live deployment

**[document-summary-assistant-995.netlify.app](https://document-summary-assistant-995.netlify.app)** (Netlify)

## Deployment

Deployed on Netlify via `@netlify/plugin-nextjs`, which packages the API route as a serverless function. Two things needed manual handling that aren't obvious from a default Next.js setup:

- **`ANTHROPIC_API_KEY`** must be added under Site settings → Environment variables.
- **`next.config.ts`** force-includes several packages via `outputFileTracingIncludes`. `pdf-parse` (via `pdfjs-dist`) and `tesseract.js` both load some of their own files through dynamic `require()`s that Next's static bundle tracer can't see, so without this they get silently pruned from the deployed function and crash at runtime (`Cannot find module …`) even though `next build` succeeds locally. `outputFileTracingExcludes` also drops the bundled `sharp`/`@img` image-optimization binaries, which this app doesn't use, to keep the function bundle smaller.

To redeploy elsewhere (Vercel, etc.): push to GitHub, import the repo, set `ANTHROPIC_API_KEY` as an environment variable, and deploy. The API route runs on the Node.js runtime (`export const runtime = "nodejs"`), which both `pdf-parse` and `tesseract.js` need — the `outputFileTracingIncludes`/`Excludes` config above is platform-agnostic and applies the same way on any Next.js host.

## Notes / limitations

- Max upload size: 15MB.
- Very long documents are truncated to ~80k characters before summarization to stay within model context limits.
- OCR runs in-process via WASM (`tesseract.js`); first request may be a few seconds slower while it downloads language data.
- No persistence — nothing is stored; each request is processed and discarded.
