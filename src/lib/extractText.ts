import os from "node:os";
import { PDFParse } from "pdf-parse";
import { createWorker } from "tesseract.js";

export type ExtractionMethod = "pdf" | "ocr";

export async function extractText(
  buffer: Buffer,
  mimeType: string,
): Promise<{ text: string; method: ExtractionMethod }> {
  if (mimeType === "application/pdf") {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return { text: result.text, method: "pdf" };
    } finally {
      await parser.destroy();
    }
  }

  // Serverless platforms (e.g. Vercel) have a read-only filesystem except
  // os.tmpdir() — cachePath must point there so tesseract.js can write the
  // downloaded language data.
  const worker = await createWorker("eng", undefined, { cachePath: os.tmpdir() });
  try {
    const {
      data: { text },
    } = await worker.recognize(buffer);
    return { text, method: "ocr" };
  } finally {
    await worker.terminate();
  }
}
