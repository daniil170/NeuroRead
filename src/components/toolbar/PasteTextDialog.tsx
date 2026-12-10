"use client";

import React, { useState } from "react";
import {
  chunkTextIntoMicroCards,
  estimateReadingMinutes,
  generateFallbackConceptMap,
  generateFallbackQuizzes,
} from "@/lib/textChunker";
import type { ReaderDocument } from "@/types/reader";

interface PasteTextDialogProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  onCreateDocument: (doc: ReaderDocument) => void;
}

/**
 * Shared accessible native <dialog> for importing custom study text.
 */
export function PasteTextDialog({
  dialogRef,
  onCreateDocument,
}: PasteTextDialogProps) {
  const [customTitle, setCustomTitle] = useState("");
  const [customText, setCustomText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const closeDialog = () => {
    setFormError(null);
    dialogRef.current?.close();
  };

  const handleSubmit = (e: React.FormEvent) => {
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

    setCustomTitle("");
    setCustomText("");
    setFormError(null);
    dialogRef.current?.close();
    onCreateDocument(doc);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="paste-dialog-title"
      onClick={(e) => {
        if (e.target === dialogRef.current) closeDialog();
      }}
      className="m-auto w-[min(92vw,36rem)] rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-6 text-[var(--nr-ink)] shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-xs"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="paste-dialog-title" className="text-lg font-bold">
              Paste Your Study Material
            </h3>
            <p className="text-xs text-[var(--nr-muted)]">
              NeuroRead auto-chunks your passage into ADHD cards, focus quizzes,
              and a visual concept map.
            </p>
          </div>
          <button
            type="button"
            onClick={closeDialog}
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
          <p role="alert" className="text-xs font-medium text-red-400">
            {formError}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={closeDialog}
            className="min-h-[2.5rem] rounded-xl border border-[var(--nr-border)] px-4 py-2 text-sm font-medium text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[2.5rem] rounded-xl bg-[var(--nr-accent)] px-4 py-2 text-sm font-semibold text-[var(--nr-accent-ink)] hover:opacity-90 cursor-pointer"
          >
            Open in NeuroRead
          </button>
        </div>
      </form>
    </dialog>
  );
}
