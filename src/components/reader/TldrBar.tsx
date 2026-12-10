"use client";

import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Zap,
} from "lucide-react";
import { requestAiAssist } from "@/lib/aiClient";
import { downloadStudyKitMarkdown } from "@/lib/exportStudyKit";
import { generateFallbackTakeaways } from "@/lib/textChunker";
import type { ReaderDocument, TargetLanguage } from "@/types/reader";

interface TldrBarProps {
  document: ReaderDocument;
  targetLanguage: TargetLanguage;
}

/**
 * 10-second "3 Key Takeaways" bar to lower reading anxiety before long passages,
 * paired with a 1-click Markdown Study Kit exporter.
 */
export function TldrBar({ document, targetLanguage }: TldrBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [takeaways, setTakeaways] = useState<string[] | null>(null);
  const [exported, setExported] = useState(false);

  const handleToggleTldr = async () => {
    const nextOpen = !expanded;
    setExpanded(nextOpen);
    if (nextOpen && !takeaways) {
      setLoading(true);
      const res = await requestAiAssist(
        {
          action: "tldr",
          title: document.title,
          fullText: document.content,
        },
        document
      );
      setTakeaways(
        res.takeaways ?? generateFallbackTakeaways(document.content)
      );
      setLoading(false);
    }
  };

  const handleExport = () => {
    downloadStudyKitMarkdown(document, takeaways, targetLanguage);
    setExported(true);
    window.setTimeout(() => setExported(false), 2200);
  };

  return (
    <section
      aria-label="Quick takeaways and study kit export"
      className="rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-3.5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => void handleToggleTldr()}
          className="inline-flex min-h-[2.25rem] items-center gap-2 rounded-xl border border-[var(--nr-accent)]/35 bg-[var(--nr-accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nr-accent)] hover:bg-[var(--nr-accent)] hover:text-[var(--nr-accent-ink)] cursor-pointer transition-colors"
        >
          <Zap className="h-3.5 w-3.5" aria-hidden="true" />
          <span>3 Key Takeaways in 10 Seconds</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nr-ink)] hover:border-[var(--nr-accent)] cursor-pointer transition-colors"
        >
          {exported ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--nr-sage)]" aria-hidden="true" />
              Exported .md
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5 text-[var(--nr-accent)]" aria-hidden="true" />
              Export Study Kit (.md)
            </>
          )}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 border-t border-[var(--nr-border)] pt-3">
          {loading ? (
            <p className="flex items-center gap-2 text-xs text-[var(--nr-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Distilling 3 core takeaways...
            </p>
          ) : (
            <ol className="space-y-2 text-sm text-[var(--nr-ink)]">
              {(takeaways ?? generateFallbackTakeaways(document.content)).map(
                (item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--nr-accent-soft)] text-[11px] font-bold text-[var(--nr-accent)]">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                )
              )}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
