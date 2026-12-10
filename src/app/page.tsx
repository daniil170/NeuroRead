"use client";

import React, { useEffect, useState } from "react";
import { BookOpenCheck, BrainCircuit, Layers, Network } from "lucide-react";
import { StandardView } from "@/components/modes/StandardView";
import { AccessibilityToolbar } from "@/components/toolbar/AccessibilityToolbar";
import { DocumentPicker } from "@/components/toolbar/DocumentPicker";
import { DEMO_SAMPLES } from "@/data/demoSamples";
import type {
  AccessibilitySettings,
  ReaderDocument,
  ReaderMode,
} from "@/types/reader";

const DEFAULT_SETTINGS: AccessibilitySettings = {
  theme: "cream",
  font: "dyslexic",
  fontSizeRem: 1.15,
  lineHeight: 1.7,
  letterSpacingEm: 0.02,
  bionicEnabled: true,
  rulerEnabled: false,
  speechRate: 1,
  targetLanguage: "Spanish",
};

export default function Home() {
  const [settings, setSettings] =
    useState<AccessibilitySettings>(DEFAULT_SETTINGS);
  const [activeDoc, setActiveDoc] = useState<ReaderDocument>(DEMO_SAMPLES[0]);
  const [mode, setMode] = useState<ReaderMode>("standard");

  useEffect(() => {
    document.documentElement.setAttribute("data-reader-theme", settings.theme);
  }, [settings.theme]);

  return (
    <div className="nr-theme-transition min-h-screen bg-[var(--nr-bg)] text-[var(--nr-ink)]">
      <a
        href="#main-reader"
        className="visually-hidden fixed left-4 top-4 z-50 rounded-lg bg-[var(--nr-accent)] px-4 py-2 text-sm font-semibold text-white"
      >
        Skip to reading workspace
      </a>

      {/* Header */}
      <header className="border-b border-[var(--nr-border)] bg-[var(--nr-surface)]/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--nr-accent)] text-white shadow-sm">
              <BrainCircuit className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight">NeuroRead</h1>
                <span className="rounded-full border border-[var(--nr-border)] bg-[var(--nr-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--nr-muted)]">
                  Adaptive Study Studio
                </span>
              </div>
              <p className="text-xs text-[var(--nr-muted)]">
                Built for dyslexia, ADHD focus, and multilingual comprehension
              </p>
            </div>
          </div>

          {/* Mode tabs */}
          <nav aria-label="Reading modes" className="flex items-center gap-1.5">
            {(
              [
                { id: "standard", label: "Reader", icon: BookOpenCheck },
                { id: "adhd", label: "ADHD Cards", icon: Layers },
                { id: "map", label: "Visual Map", icon: Network },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMode(id)}
                  className={`inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-sm font-semibold cursor-pointer transition-colors ${
                    active
                      ? "border-[var(--nr-accent)] bg-[var(--nr-accent)] text-white shadow-sm"
                      : "border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main
        id="main-reader"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        <DocumentPicker
          demos={DEMO_SAMPLES}
          activeDocId={activeDoc.id}
          onSelectDocument={setActiveDoc}
        />

        <div className="sticky top-3 z-30">
          <AccessibilityToolbar settings={settings} onChange={setSettings} />
        </div>

        {mode === "standard" && (
          <StandardView document={activeDoc} settings={settings} />
        )}

        {mode === "adhd" && (
          <div className="rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-8 text-center text-sm text-[var(--nr-muted)]">
            ADHD Micro-Card Deck &amp; Synced TTS are coming in the next step.
          </div>
        )}

        {mode === "map" && (
          <div className="rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-8 text-center text-sm text-[var(--nr-muted)]">
            Interactive Visual Concept Map is coming in Stage 4.
          </div>
        )}
      </main>
    </div>
  );
}
