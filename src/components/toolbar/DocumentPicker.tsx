"use client";

import React, { useRef, useState } from "react";
import { Brain, Cpu, FileText, Landmark, Plus, Upload } from "lucide-react";
import {
  chunkTextIntoMicroCards,
  estimateReadingMinutes,
  generateFallbackConceptMap,
  generateFallbackQuizzes,
} from "@/lib/textChunker";
import type { ReaderDocument } from "@/types/reader";

interface DocumentPickerProps {
  demos: ReaderDocument[];
  activeDocId: string;
  onSelectDocument: (doc: ReaderDocument) => void;
  onPdfFileSelected?: (file: File) => void;
  pdfLoading?: boolean;
  pdfError?: string | null;
}

const CATEGORY_ICONS = {
  Neuroscience: Brain,
  History: Landmark,
  "Technical Docs": Cpu,
} as const;

/**
 * Zero-friction onboarding bar: 3 instant 1-click demo samples, custom text paste dialog,
 * and PDF upload entry point.
 */
export function DocumentPicker({
  demos,
  activeDocId,
  onSelectDocument,
  onPdfFileSelected,
  pdfLoading = false,
  pdfError = null,
}: DocumentPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [customText, setCustomText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const openPasteDialog = () => {
    setFormError(null);
    dialogRef.current?.showModal();
  };

  const closePasteDialog = () => {
    dialogRef.current?.close();
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customText.trim();
    if (cleaned.length < 40) {
      setFormError("Please paste at least a short paragraph (40+ characters).");
      return;
    }

    const title = customTitle.trim() || "Custom Study Passage";
    const cards = chunkTextIntoMicroCards(cleaned, 2);
    const doc: ReaderDocument = {
      id: `custom-${Date.now()}`,
      title,
      category: "Custom Text",
      readingTimeMinutes: estimateReadingMinutes(cleaned),
      summary:
        cards[0]?.text ??
        "Custom study text formatted for adaptive neurodivergent reading.",
      content: cleaned,
      cards,
      quizzes: generateFallbackQuizzes(cards),
      conceptMap: generateFallbackConceptMap(title, cleaned),
      glossary: {},
    };

    onSelectDocument(doc);
    setCustomTitle("");
    setCustomText("");
    closePasteDialog();
  };

  return (
    <section aria-label="Study material selector" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--nr-ink)]">
            1-Click Interactive Demos
          </h2>
          <p className="text-xs text-[var(--nr-muted)]">
            Jump straight in — or paste notes / upload a PDF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openPasteDialog}
            className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] px-3 py-1.5 text-xs font-semibold text-[var(--nr-ink)] hover:border-[var(--nr-accent)] cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--nr-accent)]" aria-hidden="true" />
            Paste Text
          </button>

          {onPdfFileSelected && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                aria-label="Upload PDF document"
                className="visually-hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onPdfFileSelected(file);
                    e.target.value = "";
                  }
                }}
              />
              <button
                type="button"
                aria-busy={pdfLoading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[var(--nr-accent)]/40 bg-[var(--nr-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--nr-accent)] hover:bg-[var(--nr-accent)] hover:text-white cursor-pointer transition-colors"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {pdfLoading ? "Parsing PDF..." : "Upload PDF"}
              </button>
            </>
          )}
        </div>
      </div>

      {pdfError && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300"
        >
          {pdfError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {demos.map((demo) => {
          const isSelected = demo.id === activeDocId;
          const Icon =
            CATEGORY_ICONS[demo.category as keyof typeof CATEGORY_ICONS] ??
            FileText;

          return (
            <button
              key={demo.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectDocument(demo)}
              className={`group flex flex-col items-start gap-2 rounded-2xl border p-4 text-left cursor-pointer transition-all ${
                isSelected
                  ? "border-[var(--nr-accent)] bg-[var(--nr-accent-soft)]/60 shadow-sm ring-1 ring-[var(--nr-accent)]"
                  : "border-[var(--nr-border)] bg-[var(--nr-card)] hover:border-[var(--nr-accent)]/50 hover:shadow-sm"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--nr-accent)]">
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  {demo.category}
                </span>
                <span className="text-[11px] font-medium text-[var(--nr-muted)]">
                  {demo.cards.length} cards · {demo.readingTimeMinutes} min
                </span>
              </div>

              <h3 className="text-sm font-bold text-[var(--nr-ink)] group-hover:text-[var(--nr-accent)] transition-colors">
                {demo.title}
              </h3>

              <p className="line-clamp-2 text-xs leading-relaxed text-[var(--nr-muted)]">
                {demo.summary}
              </p>
            </button>
          );
        })}
      </div>

      {/* Native <dialog> for pasting custom text */}
      <dialog
        ref={dialogRef}
        aria-labelledby="paste-dialog-title"
        onClick={(e) => {
          if (e.target === dialogRef.current) closePasteDialog();
        }}
        className="m-auto w-[min(92vw,36rem)] rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-6 text-[var(--nr-ink)] shadow-xl backdrop:bg-black/45 backdrop:backdrop-blur-xs"
      >
        <form onSubmit={handleCreateCustom} className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 id="paste-dialog-title" className="text-lg font-bold">
                Paste Your Study Material
              </h3>
              <p className="text-xs text-[var(--nr-muted)]">
                NeuroRead will auto-chunk it into ADHD cards, focus quizzes, and
                a concept map.
              </p>
            </div>
            <button
              type="button"
              onClick={closePasteDialog}
              aria-label="Close paste text dialog"
              className="rounded-lg border border-[var(--nr-border)] px-2.5 py-1 text-xs font-medium text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
            >
              Esc
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="custom-doc-title"
              className="block text-xs font-semibold"
            >
              Title (optional)
            </label>
            <input
              id="custom-doc-title"
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g., Lecture 4: Cellular Respiration"
              className="w-full rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-3 py-2 text-sm text-[var(--nr-ink)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="custom-doc-body"
              className="block text-xs font-semibold"
            >
              Passage text
            </label>
            <textarea
              id="custom-doc-body"
              rows={7}
              required
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Paste textbook paragraphs, lecture notes, or articles here..."
              className="w-full rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-3 py-2 text-sm text-[var(--nr-ink)]"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-red-500">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closePasteDialog}
              className="min-h-[2.5rem] rounded-xl border border-[var(--nr-border)] px-4 py-2 text-sm font-medium text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[2.5rem] rounded-xl bg-[var(--nr-accent)] px-4 py-2 text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
            >
              Open in NeuroRead
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
