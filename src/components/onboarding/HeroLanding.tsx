"use client";

import React, { useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Cpu,
  FileText,
  Headphones,
  Landmark,
  Layers,
  Network,
  Plus,
  Sparkles,
  Upload,
} from "lucide-react";
import { NeuroReadLogo } from "@/components/brand/NeuroReadLogo";
import { PasteTextDialog } from "@/components/toolbar/PasteTextDialog";
import type { ReaderDocument, ReaderMode } from "@/types/reader";

interface HeroLandingProps {
  demos: ReaderDocument[];
  onLaunchDemo: (doc: ReaderDocument, initialMode?: ReaderMode) => void;
  onPdfFileSelected: (file: File) => void;
  pdfLoading?: boolean;
  pdfError?: string | null;
}

const DEMO_ICONS = {
  Neuroscience: Brain,
  History: Landmark,
  "Technical Docs": Cpu,
} as const;

/**
 * Zero-friction hero onboarding screen with 1-click instant demo launch,
 * 3 curated study domains, and immediate PDF or custom text import.
 */
export function HeroLanding({
  demos,
  onLaunchDemo,
  onPdfFileSelected,
  pdfLoading = false,
  pdfError = null,
}: HeroLandingProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 py-6 sm:py-10">
      {/* Hero Core */}
      <section
        aria-labelledby="hero-headline"
        className="rounded-3xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-7 sm:p-11 shadow-sm"
      >
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <NeuroReadLogo size={42} className="text-[var(--nr-ink)]" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold tracking-tight text-[var(--nr-ink)]">
                NeuroRead
              </span>
              <span className="rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--nr-muted)]">
                Accessible Education · No Sign-Up Required
              </span>
            </div>
          </div>

          <div className="max-w-3xl space-y-4">
            <h1
              id="hero-headline"
              className="text-3xl sm:text-5xl font-bold tracking-tight text-balance leading-[1.12] text-[var(--nr-ink)]"
            >
              Read complex material without cognitive overload.
            </h1>
            <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-[var(--nr-muted)]">
              An adaptive study studio engineered for{" "}
              <strong className="font-semibold text-[var(--nr-ink)]">
                dyslexia, ADHD, and multilingual learners
              </strong>
              . Switch between Bionic Reading, bite-sized micro-cards, synced
              voice narration, and interactive concept graphs in one click.
            </p>
          </div>

          {/* Primary 1-Click Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onLaunchDemo(demos[0], "standard")}
              className="inline-flex min-h-[3rem] items-center gap-2.5 rounded-xl bg-[var(--nr-accent)] px-6 py-3 text-sm sm:text-base font-semibold text-[var(--nr-accent-ink)] shadow-sm hover:opacity-90 cursor-pointer transition-opacity"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Launch Instant Demo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => dialogRef.current?.showModal()}
              className="inline-flex min-h-[3rem] items-center gap-2 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-5 py-3 text-sm font-semibold text-[var(--nr-ink)] hover:border-[var(--nr-accent)] cursor-pointer transition-colors"
            >
              <Plus className="h-4 w-4 text-[var(--nr-accent)]" aria-hidden="true" />
              Paste Your Text
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Upload PDF file"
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
              className="inline-flex min-h-[3rem] items-center gap-2 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-5 py-3 text-sm font-semibold text-[var(--nr-ink)] hover:border-[var(--nr-accent)] cursor-pointer transition-colors"
            >
              <Upload className="h-4 w-4 text-[var(--nr-accent)]" aria-hidden="true" />
              {pdfLoading ? "Parsing PDF..." : "Import PDF"}
            </button>
          </div>

          {pdfError && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-400"
            >
              {pdfError}
            </p>
          )}

          {/* Compact capability strip */}
          <div className="grid grid-cols-2 gap-3 border-t border-[var(--nr-border)] pt-6 sm:grid-cols-4">
            {[
              {
                icon: BookOpen,
                title: "Dyslexia Studio",
                desc: "Lexend, spacing & Focus Ruler",
              },
              {
                icon: Layers,
                title: "ADHD Micro-Cards",
                desc: "2-sentence chunks & Recall Quests",
              },
              {
                icon: Headphones,
                title: "HD Voice + Sync",
                desc: "ElevenLabs / Browser TTS",
              },
              {
                icon: Network,
                title: "Concept Graph",
                desc: "Obsidian-style visual map",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--nr-ink)]">
                  <Icon
                    className="h-3.5 w-3.5 text-[var(--nr-accent)]"
                    aria-hidden="true"
                  />
                  {title}
                </div>
                <p className="text-xs text-[var(--nr-muted)]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Instant Topic Cards */}
      <section aria-labelledby="hero-demos-heading" className="space-y-4">
        <div>
          <h2
            id="hero-demos-heading"
            className="text-base font-bold text-[var(--nr-ink)]"
          >
            Or pick an interactive demo topic
          </h2>
          <p className="text-xs text-[var(--nr-muted)]">
            Preloaded with Bionic text, ELI12 glossary, focus checkpoints, and a
            concept graph
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {demos.map((demo) => {
            const Icon =
              DEMO_ICONS[demo.category as keyof typeof DEMO_ICONS] ?? FileText;
            return (
              <div
                key={demo.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-5 transition-colors hover:border-[var(--nr-accent)]/60"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--nr-accent)]">
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {demo.category}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--nr-muted)]">
                      {demo.cards.length} cards · {demo.readingTimeMinutes} min
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[var(--nr-ink)]">
                    {demo.title}
                  </h3>

                  <p className="text-xs leading-relaxed text-[var(--nr-muted)]">
                    {demo.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onLaunchDemo(demo, "standard")}
                    className="inline-flex min-h-[2.25rem] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--nr-ink)] hover:border-[var(--nr-accent)] cursor-pointer transition-colors"
                  >
                    Open Reader
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchDemo(demo, "adhd")}
                    className="inline-flex min-h-[2.25rem] items-center justify-center gap-1 rounded-xl border border-[var(--nr-accent)]/40 bg-[var(--nr-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--nr-accent)] hover:bg-[var(--nr-accent)] hover:text-[var(--nr-accent-ink)] cursor-pointer transition-colors"
                  >
                    ADHD Deck
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <PasteTextDialog
        dialogRef={dialogRef}
        onCreateDocument={(doc) => onLaunchDemo(doc, "standard")}
      />
    </div>
  );
}
