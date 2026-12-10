"use client";

import React, { useEffect, useRef, useState } from "react";
import { Languages, Loader2, Sparkles, Volume2, X } from "lucide-react";
import { requestAiAssist } from "@/lib/aiClient";
import type {
  AiActionType,
  ReaderDocument,
  TargetLanguage,
} from "@/types/reader";

export interface TermLookupState {
  selection: string;
  anchorRect: { top: number; left: number; bottom: number; width: number };
}

interface TermPopoverProps {
  lookup: TermLookupState | null;
  activeDoc: ReaderDocument;
  targetLanguage: TargetLanguage;
  onClose: () => void;
}

/**
 * Viewport-clamped popover triggered on word click or phrase highlight.
 * Provides "Explain Simply (ELI12)" and "Translate" via /api/ai with smart fallback.
 */
export function TermPopover({
  lookup,
  activeDoc,
  targetLanguage,
  onClose,
}: TermPopoverProps) {
  const [tab, setTab] = useState<Exclude<AiActionType, "concept-map">>("eli12");
  const [loading, setLoading] = useState(false);
  const [resultText, setResultText] = useState<string>("");
  const [providerMode, setProviderMode] = useState<"ai" | "fallback">("fallback");
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!lookup) return;

    let cancelled = false;
    const fetchAssist = async () => {
      setLoading(true);
      const res = await requestAiAssist(
        {
          action: tab,
          selection: lookup.selection,
          context: activeDoc.content,
          targetLanguage,
        },
        activeDoc
      );
      if (cancelled) return;
      setResultText(
        tab === "eli12"
          ? (res.explanation ?? "No explanation available.")
          : (res.translation ?? "No translation available.")
      );
      setProviderMode(res.mode);
      setLoading(false);
    };

    void fetchAssist();
    return () => {
      cancelled = true;
    };
  }, [lookup, tab, activeDoc, targetLanguage]);

  useEffect(() => {
    if (!lookup) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [lookup, onClose]);

  if (!lookup) return null;

  const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1024;
  const viewportHeight =
    typeof window !== "undefined" ? window.innerHeight : 768;

  const cardWidth = Math.min(360, viewportWidth - 24);
  const rawLeft =
    lookup.anchorRect.left + lookup.anchorRect.width / 2 - cardWidth / 2;
  const clampedLeft = Math.max(
    12,
    Math.min(rawLeft, viewportWidth - cardWidth - 12)
  );

  const spaceBelow = viewportHeight - lookup.anchorRect.bottom;
  const placeAbove = spaceBelow < 240 && lookup.anchorRect.top > 240;
  const topPosition = placeAbove
    ? Math.max(12, lookup.anchorRect.top - 220)
    : Math.min(viewportHeight - 230, lookup.anchorRect.bottom + 10);

  const speakExplanation = () => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      !resultText
    ) {
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(resultText);
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  };

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`Reading assistant for ${lookup.selection}`}
      style={{
        width: `${cardWidth}px`,
        left: `${clampedLeft}px`,
        top: `${topPosition}px`,
      }}
      className="fixed z-50 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-4 text-[var(--nr-ink)] shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-start justify-between gap-2 border-b border-[var(--nr-border)] pb-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[var(--nr-ink)]">
            “{lookup.selection}”
          </p>
          <span className="text-[11px] font-medium text-[var(--nr-muted)]">
            {providerMode === "ai"
              ? "AI Explanation"
              : "Instant Smart Assistant"}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close assistant popover"
          className="rounded-lg border border-[var(--nr-border)] p-1.5 text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div
        role="group"
        aria-label="Assistant mode"
        className="mt-2.5 flex items-center gap-1.5"
      >
        <button
          type="button"
          aria-pressed={tab === "eli12"}
          onClick={() => setTab("eli12")}
          className={`inline-flex min-h-[2rem] flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
            tab === "eli12"
              ? "border-[var(--nr-accent)] bg-[var(--nr-accent)] text-[var(--nr-accent-ink)]"
              : "border-[var(--nr-border)] bg-[var(--nr-surface)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Explain (ELI12)
        </button>

        <button
          type="button"
          aria-pressed={tab === "translate"}
          onClick={() => setTab("translate")}
          className={`inline-flex min-h-[2rem] flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
            tab === "translate"
              ? "border-[var(--nr-accent)] bg-[var(--nr-accent)] text-[var(--nr-accent-ink)]"
              : "border-[var(--nr-border)] bg-[var(--nr-surface)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
          }`}
        >
          <Languages className="h-3.5 w-3.5" aria-hidden="true" />
          {targetLanguage}
        </button>
      </div>

      <div className="mt-3 min-h-[4.5rem] rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)]/70 p-3 text-sm leading-relaxed text-[var(--nr-ink)]">
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-[var(--nr-muted)]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Simplifying concept...
          </div>
        ) : (
          <p>{resultText}</p>
        )}
      </div>

      {!loading && resultText && (
        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            onClick={speakExplanation}
            className="inline-flex min-h-[2rem] items-center gap-1.5 rounded-lg border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2.5 py-1 text-xs font-medium text-[var(--nr-ink)] hover:border-[var(--nr-accent)] cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5 text-[var(--nr-accent)]" aria-hidden="true" />
            Listen
          </button>
        </div>
      )}
    </div>
  );
}
