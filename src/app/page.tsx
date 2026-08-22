"use client";

import { useCallback, useMemo, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";

type SummaryLength = "short" | "medium" | "long";

type ApiResult = {
  summary: string;
  extractionMethod: "pdf" | "ocr";
  extractedChars: number;
};

function parseSummary(raw: string): { intro: string; keyPoints: string[] } {
  const marker = "### Key Points";
  const idx = raw.indexOf(marker);
  if (idx === -1) {
    return { intro: raw.replace(/^### Summary\s*/i, "").trim(), keyPoints: [] };
  }
  const intro = raw
    .slice(0, idx)
    .replace(/^### Summary\s*/i, "")
    .trim();
  const pointsBlock = raw.slice(idx + marker.length);
  const keyPoints = pointsBlock
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("-") || line.startsWith("•"))
    .map((line) => line.replace(/^[-•]\s*/, "").trim())
    .filter(Boolean);
  return { intro, keyPoints };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [length, setLength] = useState<SummaryLength>("medium");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiResult | null>(null);

  const onDrop = useCallback((acceptedFiles: File[], rejections: FileRejection[]) => {
    setError(null);
    setResult(null);
    if (rejections.length > 0) {
      setError(rejections[0]?.errors?.[0]?.message ?? "That file couldn't be used.");
      return;
    }
    if (acceptedFiles.length > 0) setFile(acceptedFiles[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    maxSize: 15 * 1024 * 1024,
    accept: {
      "application/pdf": [".pdf"],
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
    },
  });

  const parsed = useMemo(() => (result ? parseSummary(result.summary) : null), [result]);

  async function handleSubmit() {
    if (!file || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("length", length);
      const res = await fetch("/api/summarize", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setResult(data as ApiResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 bg-gray-50 dark:bg-neutral-950">
      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10 sm:py-16">
        <header className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 sm:text-3xl">
            Document Summary Assistant
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Upload a PDF or a scanned image. Get a smart summary with key points, in seconds.
          </p>
        </header>

        <section
          {...getRootProps()}
          className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
            isDragActive
              ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
              : "border-gray-300 bg-white hover:border-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-neutral-500"
          }`}
        >
          <input {...getInputProps()} />
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {isDragActive ? "Drop the file here…" : "Drag & drop a PDF or image here"}
          </p>
          <p className="mt-1 text-xs text-gray-400">or click to browse · PDF, PNG, JPG, WEBP · max 15MB</p>
        </section>

        {file && (
          <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm dark:border-neutral-800 dark:bg-neutral-900">
            <span className="truncate text-gray-700 dark:text-gray-300">
              {file.name} <span className="text-gray-400">({formatBytes(file.size)})</span>
            </span>
            <button
              onClick={() => {
                setFile(null);
                setResult(null);
                setError(null);
              }}
              className="ml-3 shrink-0 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              Remove
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Summary length:</span>
            <div className="flex overflow-hidden rounded-lg border border-gray-200 dark:border-neutral-700">
              {(["short", "medium", "long"] as SummaryLength[]).map((opt) => (
                <button
                  key={opt}
                  onClick={() => setLength(opt)}
                  className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    length === opt
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-600 hover:bg-gray-50 dark:bg-neutral-900 dark:text-gray-300 dark:hover:bg-neutral-800"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!file || loading}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 dark:disabled:bg-neutral-800"
          >
            {loading ? "Summarizing…" : "Generate Summary"}
          </button>
        </div>

        {loading && (
          <div className="flex items-center gap-3 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300">
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            Extracting text and generating your summary. Scanned images may take a bit longer.
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {parsed && (
          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="mb-4 flex items-center justify-between text-xs text-gray-400">
              <span>
                Extracted via {result?.extractionMethod === "ocr" ? "OCR" : "PDF parsing"} ·{" "}
                {result?.extractedChars.toLocaleString()} characters
              </span>
            </div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Summary
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-800 dark:text-gray-200">
              {parsed.intro}
            </p>
            {parsed.keyPoints.length > 0 && (
              <>
                <h2 className="mt-5 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Key Points
                </h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                  {parsed.keyPoints.map((point, i) => (
                    <li key={i}>{point}</li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
