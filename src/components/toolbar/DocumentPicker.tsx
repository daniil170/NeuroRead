"use client";

import React, { useRef } from "react";
import { Brain, Cpu, FileText, Landmark, Plus, Upload } from "lucide-react";
import { PasteTextDialog } from "@/components/toolbar/PasteTextDialog";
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
 * Compact studio material switcher: 3 instant 1-click demo cards,
 * custom text paste dialog, and PDF upload entry point.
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

  return (
    <section aria-label="Study material selector" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--nr-ink)]">
            Study Material
          </h2>
          <p className="text-xs text-[var(--nr-muted)]">
            Switch topic in 1 click, paste notes, or import a PDF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.showModal()}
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
                className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[var(--nr-accent)]/40 bg-[var(--nr-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--nr-accent)] hover:bg-[var(--nr-accent)] hover:text-[var(--nr-accent-ink)] cursor-pointer transition-colors"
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
          className="rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs text-red-400"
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
                  ? "border-[var(--nr-accent)] bg-[var(--nr-accent-soft)]/70 shadow-sm ring-1 ring-[var(--nr-accent)]"
                  : "border-[var(--nr-border)] bg-[var(--nr-card)] hover:border-[var(--nr-accent)]/50"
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

      <PasteTextDialog
        dialogRef={dialogRef}
        onCreateDocument={onSelectDocument}
      />
    </section>
  );
}
