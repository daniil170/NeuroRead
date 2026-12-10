"use client";

import {
  chunkTextIntoMicroCards,
  estimateReadingMinutes,
  generateFallbackConceptMap,
  generateFallbackQuizzes,
} from "@/lib/textChunker";
import type { ReaderDocument } from "@/types/reader";

/**
 * Extracts readable prose from a client-side PDF file using pdfjs-dist
 * and converts it into a full ReaderDocument with micro-cards, quizzes, and a concept map.
 */
export async function parsePdfToDocument(file: File): Promise<ReaderDocument> {
  if (typeof window === "undefined") {
    throw new Error("PDF parsing can only run in the browser.");
  }

  const pdfjsLib = await import("pdfjs-dist");

  // Resolve worker from pdfjs-dist package URL for Next.js bundler compatibility
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString();
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageParagraphs: string[] = [];
  const maxPages = Math.min(pdf.numPages, 25);

  for (let pageNum = 1; pageNum <= maxPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    const lines: string[] = [];
    let currentLine = "";
    let lastY: number | null = null;

    for (const item of textContent.items) {
      if (!("str" in item)) continue;
      const textItem = item as { str: string; transform?: number[] };
      const y = textItem.transform?.[5] ?? null;

      if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = textItem.str;
      } else {
        currentLine += (currentLine && textItem.str ? " " : "") + textItem.str;
      }
      lastY = y;
    }

    if (currentLine.trim()) lines.push(currentLine.trim());

    const pageText = lines
      .join(" ")
      .replace(/\s+/g, " ")
      .replace(/-\s+/g, "")
      .trim();

    if (pageText.length > 0) {
      pageParagraphs.push(pageText);
    }
  }

  const fullText = pageParagraphs.join("\n\n").trim();
  if (fullText.length < 30) {
    throw new Error(
      "Could not extract enough readable text from this PDF (it may be scanned images)."
    );
  }

  const cleanTitle =
    file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim() ||
    "Uploaded PDF Document";

  const cards = chunkTextIntoMicroCards(fullText, 2);

  return {
    id: `pdf-${Date.now()}`,
    title: cleanTitle,
    category: "PDF Upload",
    readingTimeMinutes: estimateReadingMinutes(fullText),
    summary:
      cards[0]?.text ??
      `Extracted ${pdf.numPages} page(s) from ${file.name} for adaptive reading.`,
    content: fullText,
    cards,
    quizzes: generateFallbackQuizzes(cards),
    conceptMap: generateFallbackConceptMap(cleanTitle, fullText),
    glossary: {},
  };
}
