"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Layers,
  Moon,
  Network,
  Sun,
} from "lucide-react";
import { NeuroReadLogo } from "@/components/brand/NeuroReadLogo";
import { AdhdCardDeck } from "@/components/modes/AdhdCardDeck";
import { ConceptMap } from "@/components/modes/ConceptMap";
import { StandardView } from "@/components/modes/StandardView";
import { HeroLanding } from "@/components/onboarding/HeroLanding";
import { IntroSplash } from "@/components/onboarding/IntroSplash";
import { AudioPlayer } from "@/components/reader/AudioPlayer";
import {
  TermPopover,
  type TermLookupState,
} from "@/components/reader/TermPopover";
import { TldrBar } from "@/components/reader/TldrBar";
import { AccessibilityToolbar } from "@/components/toolbar/AccessibilityToolbar";
import { DocumentPicker } from "@/components/toolbar/DocumentPicker";
import { FocusTimerBar } from "@/components/toolbar/FocusTimerBar";
import { DEMO_SAMPLES } from "@/data/demoSamples";
import { parsePdfToDocument } from "@/lib/pdfParser";
import { splitIntoSentences } from "@/lib/textChunker";
import type {
  AccessibilitySettings,
  ConceptGraph,
  ReaderDocument,
  ReaderMode,
} from "@/types/reader";

const DEFAULT_SETTINGS: AccessibilitySettings = {
  theme: "dark",
  font: "dyslexic",
  fontSizeRem: 1.15,
  lineHeight: 1.7,
  letterSpacingEm: 0.02,
  bionicEnabled: true,
  rulerEnabled: false,
  speechRate: 1,
  targetLanguage: "Spanish",
};

const LANDING_NAV_LINKS = [
  { href: "#who-its-for", label: "Who it's for" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#guide", label: "Guide" },
];

export default function Home() {
  const [showIntro, setShowIntro] = useState(true);
  const [showLanding, setShowLanding] = useState(true);
  const [settings, setSettings] =
    useState<AccessibilitySettings>(DEFAULT_SETTINGS);
  const [activeDoc, setActiveDoc] = useState<ReaderDocument>(DEMO_SAMPLES[0]);
  const [mode, setMode] = useState<ReaderMode>("standard");
  const [adhdCardIndex, setAdhdCardIndex] = useState(0);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState<number | null>(
    null
  );
  const [activeWordCharOffset, setActiveWordCharOffset] = useState<
    number | null
  >(null);
  const [termLookup, setTermLookup] = useState<TermLookupState | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-reader-theme", settings.theme);
  }, [settings.theme]);

  const handleIntroComplete = useCallback(() => {
    try {
      sessionStorage.setItem("neuroread-intro-seen", "1");
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    setShowIntro(false);
  }, []);

  const handleSelectDocument = (doc: ReaderDocument) => {
    setActiveDoc(doc);
    setAdhdCardIndex(0);
    setActiveSentenceIndex(null);
    setActiveWordCharOffset(null);
    setTermLookup(null);
    setPdfError(null);
  };

  const handleLaunchDemo = (
    doc: ReaderDocument,
    initialMode: ReaderMode = "standard"
  ) => {
    handleSelectDocument(doc);
    setMode(initialMode);
    setShowLanding(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleReturnHome = () => {
    setShowLanding(true);
    setTermLookup(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handlePdfUpload = async (file: File) => {
    setPdfLoading(true);
    setPdfError(null);
    try {
      const parsedDoc = await parsePdfToDocument(file);
      handleSelectDocument(parsedDoc);
      setShowLanding(false);
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : "Failed to parse PDF file."
      );
    } finally {
      setPdfLoading(false);
    }
  };

  const handleActiveSpeechChange = useCallback(
    (sentenceIdx: number | null, wordOffset: number | null) => {
      setActiveSentenceIndex(sentenceIdx);
      setActiveWordCharOffset(wordOffset);
    },
    []
  );

  const handleWordClick = useCallback((word: string, rect: DOMRect) => {
    setTermLookup({
      selection: word,
      anchorRect: {
        top: rect.top,
        left: rect.left,
        bottom: rect.bottom,
        width: rect.width,
      },
    });
  }, []);

  const handleReaderMouseUp = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const text = sel.toString().trim();
    if (text.length < 3 || text.length > 200) return;

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    setTermLookup({
      selection: text,
      anchorRect: {
        top: rect.top,
        left: rect.left,
        bottom: rect.bottom,
        width: rect.width,
      },
    });
  }, []);

  const handleUpdateConceptMap = useCallback((nextMap: ConceptGraph) => {
    setActiveDoc((prev) => ({ ...prev, conceptMap: nextMap }));
  }, []);

  const ttsSentences = useMemo(() => {
    if (mode === "adhd") {
      return activeDoc.cards[adhdCardIndex]?.sentences ?? [];
    }
    return activeDoc.content
      .split(/\n{2,}/)
      .flatMap((p) => splitIntoSentences(p.trim()));
  }, [mode, activeDoc, adhdCardIndex]);

  return (
    <div className="nr-theme-transition min-h-screen bg-[var(--nr-bg)] text-[var(--nr-ink)]">
      <IntroSplash visible={showIntro} onComplete={handleIntroComplete} />

      <a
        href="#main-reader"
        className="visually-hidden fixed left-4 top-4 z-50 rounded-lg bg-[var(--nr-accent)] px-4 py-2 text-sm font-semibold text-[var(--nr-accent-ink)]"
      >
        Skip to content
      </a>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--nr-border)] bg-[var(--nr-bg)]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={handleReturnHome}
            aria-label="NeuroRead home"
            className="flex items-center gap-2.5 text-left cursor-pointer rounded-xl p-1 -ml-1 hover:opacity-90 transition-opacity"
          >
            <NeuroReadLogo size={34} className="text-[var(--nr-ink)]" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight">
                  NeuroRead
                </span>
                <span className="hidden sm:inline-block rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--nr-muted)]">
                  Adaptive Studio
                </span>
              </div>
            </div>
          </button>

          {/* Landing Anchor Navigation */}
          {showLanding && (
            <nav
              aria-label="Landing sections"
              className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--nr-muted)]"
            >
              {LANDING_NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="hover:text-[var(--nr-ink)] transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {/* Global Theme Toggle (Dark / Cream) */}
            <button
              type="button"
              aria-pressed={settings.theme === "dark"}
              aria-label={
                settings.theme === "dark"
                  ? "Switch to warm cream light mode"
                  : "Switch to editorial dark mode"
              }
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  theme: prev.theme === "dark" ? "cream" : "dark",
                }))
              }
              className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] px-3 py-1.5 text-xs font-medium text-[var(--nr-muted)] hover:border-[var(--nr-accent)] hover:text-[var(--nr-ink)] cursor-pointer transition-colors"
            >
              {settings.theme === "dark" ? (
                <>
                  <Sun
                    className="h-3.5 w-3.5 text-[var(--nr-accent)]"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">Cream</span>
                </>
              ) : (
                <>
                  <Moon
                    className="h-3.5 w-3.5 text-[var(--nr-accent)]"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            {!showLanding ? (
              <>
                <button
                  type="button"
                  onClick={handleReturnHome}
                  className="inline-flex min-h-[2.25rem] items-center gap-1 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-3 py-1.5 text-xs font-medium text-[var(--nr-muted)] hover:border-[var(--nr-accent)] hover:text-[var(--nr-ink)] cursor-pointer transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Overview</span>
                </button>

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
                        onClick={() => {
                          setMode(id);
                          setActiveSentenceIndex(null);
                          setActiveWordCharOffset(null);
                          setTermLookup(null);
                        }}
                        className={`inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                          active
                            ? "border-[var(--nr-accent)] bg-[var(--nr-accent)] text-[var(--nr-accent-ink)] shadow-sm"
                            : "border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </nav>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleLaunchDemo(DEMO_SAMPLES[0], "standard")}
                className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl bg-[var(--nr-accent)] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[var(--nr-accent-ink)] hover:opacity-90 cursor-pointer"
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        id="main-reader"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8"
      >
        {showLanding ? (
          <HeroLanding
            demos={DEMO_SAMPLES}
            onLaunchDemo={handleLaunchDemo}
            onPdfFileSelected={handlePdfUpload}
            pdfLoading={pdfLoading}
            pdfError={pdfError}
          />
        ) : (
          <>
            <DocumentPicker
              demos={DEMO_SAMPLES}
              activeDocId={activeDoc.id}
              onSelectDocument={handleSelectDocument}
              onPdfFileSelected={handlePdfUpload}
              pdfLoading={pdfLoading}
              pdfError={pdfError}
            />

            <FocusTimerBar />

            <div className="sticky top-[4.25rem] z-30 space-y-2.5">
              <AccessibilityToolbar settings={settings} onChange={setSettings} />
              {mode !== "map" && (
                <AudioPlayer
                  key={`${activeDoc.id}-${mode}-${mode === "adhd" ? adhdCardIndex : "all"}`}
                  sentences={ttsSentences}
                  rate={settings.speechRate}
                  onRateChange={(r) => setSettings({ ...settings, speechRate: r })}
                  onActiveChange={handleActiveSpeechChange}
                  contextLabel={
                    mode === "adhd" ? `Card ${adhdCardIndex + 1}` : "Full text"
                  }
                />
              )}
            </div>

            {mode !== "map" && (
              <TldrBar
                key={activeDoc.id}
                document={activeDoc}
                targetLanguage={settings.targetLanguage}
              />
            )}

            <div onMouseUp={mode !== "map" ? handleReaderMouseUp : undefined}>
              {mode === "standard" && (
                <StandardView
                  document={activeDoc}
                  settings={settings}
                  activeSentenceIndex={activeSentenceIndex}
                  activeWordCharOffset={activeWordCharOffset}
                  onWordClick={handleWordClick}
                />
              )}

              {mode === "adhd" && (
                <AdhdCardDeck
                  key={activeDoc.id}
                  document={activeDoc}
                  settings={settings}
                  activeCardIndex={adhdCardIndex}
                  onCardIndexChange={setAdhdCardIndex}
                  activeSentenceIndex={activeSentenceIndex}
                  activeWordCharOffset={activeWordCharOffset}
                  onWordClick={handleWordClick}
                />
              )}

              {mode === "map" && (
                <ConceptMap
                  key={activeDoc.id}
                  document={activeDoc}
                  onUpdateConceptMap={handleUpdateConceptMap}
                />
              )}
            </div>
          </>
        )}
      </main>

      <TermPopover
        lookup={termLookup}
        activeDoc={activeDoc}
        targetLanguage={settings.targetLanguage}
        onClose={() => setTermLookup(null)}
      />
    </div>
  );
}
