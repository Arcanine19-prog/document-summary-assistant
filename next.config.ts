import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse", "pdfjs-dist", "tesseract.js"],
  // sharp (image optimization) is pulled into the server trace by default,
  // but this app never uses next/image — drop it to shrink the deploy bundle.
  outputFileTracingExcludes: {
    "*": ["node_modules/@img/**", "node_modules/sharp/**"],
  },
  // pdfjs-dist (used by pdf-parse) and tesseract.js both dynamically require
  // files Next's static tracer can't see: @napi-rs/canvas (DOMMatrix
  // polyfill, needed even for plain text extraction since PDFs use transform
  // matrices for text positioning), pdfjs-dist's own pdf.worker.mjs, and
  // tesseract.js's worker-script entry. Force all of them into the bundle.
  outputFileTracingIncludes: {
    "/api/summarize": [
      "node_modules/@napi-rs/canvas*/**",
      "node_modules/pdfjs-dist/**",
      "node_modules/tesseract.js/**",
      "node_modules/tesseract.js-core/**",
      "node_modules/bmp-js/**",
      "node_modules/idb-keyval/**",
      "node_modules/is-url/**",
      "node_modules/node-fetch/**",
      "node_modules/opencollective-postinstall/**",
      "node_modules/regenerator-runtime/**",
      "node_modules/wasm-feature-detect/**",
      "node_modules/zlibjs/**",
    ],
  },
};

export default nextConfig;
