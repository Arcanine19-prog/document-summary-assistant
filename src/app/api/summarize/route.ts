import { NextRequest, NextResponse } from "next/server";
import { extractText } from "@/lib/extractText";
import { summarizeText, type SummaryLength } from "@/lib/summarize";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);
const MAX_BYTES = 15 * 1024 * 1024;
const VALID_LENGTHS = new Set<SummaryLength>(["short", "medium", "long"]);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const lengthInput = formData.get("length");
    const length: SummaryLength = VALID_LENGTHS.has(lengthInput as SummaryLength)
      ? (lengthInput as SummaryLength)
      : "medium";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload a PDF, PNG, JPG, or WEBP." },
        { status: 400 },
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File is too large. Maximum size is 15MB." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { text, method } = await extractText(buffer, file.type);

    if (!text || text.trim().length < 20) {
      return NextResponse.json(
        {
          error:
            method === "ocr"
              ? "Couldn't read any text from this image. Try a clearer scan."
              : "Couldn't extract text from this PDF. It may be a scanned/image-only PDF — try uploading it as an image instead.",
        },
        { status: 422 },
      );
    }

    const summary = await summarizeText(text, length);

    return NextResponse.json({
      summary,
      extractionMethod: method,
      extractedChars: text.length,
    });
  } catch (err) {
    console.error("Summarize error:", err);
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
