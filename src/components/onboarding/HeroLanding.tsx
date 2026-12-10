"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  FileText,
  Flame,
  Globe2,
  Headphones,
  Landmark,
  Layers,
  Network,
  Plus,
  Ruler,
  Sparkles,
  Timer,
  Upload,
  Zap,
} from "lucide-react";
import { BionicText } from "@/components/reader/BionicText";
import { PasteTextDialog } from "@/components/toolbar/PasteTextDialog";
import type { ReaderDocument, ReaderMode } from "@/types/reader";

interface HeroLandingProps {
  demos: ReaderDocument[];
  onLaunchDemo: (doc: ReaderDocument, initialMode?: ReaderMode) => void;
  onPdfFileSelected: (file: File) => void;
  pdfLoading?: boolean;
  pdfError?: string | null;
}

type PreviewTab = "standard" | "bionic" | "dyslexia" | "adhd";
type GuideTab = "cram" | "deep" | "research";

const PREVIEW_TABS: { id: PreviewTab; label: string }[] = [
  { id: "standard", label: "Standard" },
  { id: "bionic", label: "Bionic Reading" },
  { id: "dyslexia", label: "Dyslexia Safe" },
  { id: "adhd", label: "ADHD Micro-Card" },
];

const PREVIEW_PARAGRAPH =
  "Within the prefrontal cortex, networks of pyramidal neurons sustain persistent electrical firing even after a stimulus disappears from view. Balanced dopaminergic modulation tunes the signal-to-noise ratio across cortical microcircuits so relevant details stand out from background distraction.";

const PREVIEW_MICRO_CARD =
  "Within the prefrontal cortex, pyramidal neurons sustain electrical firing even after a stimulus vanishes. Balanced dopamine tunes the signal-to-noise ratio so key ideas stand out.";

const HEADLINE_WORDS = [
  "Turn",
  "dense",
  "lectures",
  "into",
  "calm,",
  "focused",
  "learning.",
];

const WHO_CARDS = [
  {
    icon: Zap,
    audience: "Students with ADHD",
    tag: "Momentum & Dopamine",
    description:
      "Replace intimidating walls of text with 2-sentence micro-cards, Bionic eye-anchoring, a live Flow Meter, and dopamine-boosting focus quizzes.",
    bullets: [
      "2–3 sentence swipeable cards",
      "Focus XP & Active Recall Quests",
      "Ambient Brown Noise & Pomodoro",
    ],
  },
  {
    icon: Eye,
    audience: "Learners with Dyslexia",
    tag: "Zero Visual Crowding",
    description:
      "Reduce glare and line-skipping with wide-aperture Lexend typography, warm Cream and Mint surfaces, custom letter spacing, and a translucent Reading Ruler.",
    bullets: [
      "Lexend & custom letter/line spacing",
      "Low-halation Cream, Mint & Graphite themes",
      "Keyboard & mouse Reading Ruler",
    ],
  },
  {
    icon: Globe2,
    audience: "ESL & International Students",
    tag: "Instant Clarity",
    description:
      "Click any unfamiliar academic term for a plain-English ELI12 explanation, instant translation into 6 languages, and natural ElevenLabs HD Voice narration.",
    bullets: [
      "1-click ELI12 plain-English popover",
      "6-language contextual translation",
      "Synced ElevenLabs & Browser TTS",
    ],
  },
];

const HOW_STEPS = [
  {
    step: "Step 01",
    title: "Drop any material",
    description:
      "Upload a dense textbook PDF, paste your lecture notes, or open one of our 3 curated interactive demos in a single click — zero sign-up required.",
    icon: Upload,
  },
  {
    step: "Step 02",
    title: "Adapt your environment",
    description:
      "Tune spacing and Lexend typography, toggle Bionic Reading, switch on soft rain noise, or slice the passage into ADHD-friendly micro-cards.",
    icon: Layers,
  },
  {
    step: "Step 03",
    title: "Master & retain",
    description:
      "Test yourself with AI Active Recall Quests, explore ideas on a live Obsidian-style Concept Map, and export a clean Markdown Study Kit.",
    icon: Network,
  },
];

const STUDIO_FEATURES = [
  {
    icon: Sparkles,
    title: "Bionic Reading & Lexend",
    desc: "Fixation-point bolding paired with dyslexia-safe fonts and custom letter/line spacing.",
  },
  {
    icon: Ruler,
    title: "Dynamic Reading Ruler",
    desc: "A gentle focus band following your pointer or ↑/↓ keys while dimming surrounding lines.",
  },
  {
    icon: Headphones,
    title: "ElevenLabs HD Voice",
    desc: "Natural voice narration with live waveform, speed control, and automatic browser fallback.",
  },
  {
    icon: Network,
    title: "Obsidian-Style Force Graph",
    desc: "Interactive physics-driven concept map with drag-and-drop nodes, quotes, and ELI12 cards.",
  },
  {
    icon: Timer,
    title: "Web Audio Focus Timer",
    desc: "Built-in 15/25-minute Pomodoro timer with zero-dependency Brown Noise and Soft Rain.",
  },
  {
    icon: Download,
    title: "10s TL;DR & .md Export",
    desc: "Instant 3-bullet overview before reading and 1-click Markdown Study Kit download.",
  },
];

const GUIDE_SCENARIOS: {
  id: GuideTab;
  title: string;
  badge: string;
  summary: string;
  steps: string[];
  targetMode: ReaderMode;
}[] = [
  {
    id: "cram",
    title: "15-Minute Exam Cram",
    badge: "Fast Recall",
    summary:
      "Ideal right before a quiz or seminar when you need high-signal comprehension without getting lost.",
    steps: [
      "Open the 10-Second TL;DR Bar to preview the 3 main takeaways first.",
      "Switch to ADHD Cards mode and swipe through 2-sentence focus blocks.",
      "Finish with an AI Active Recall Quest (+150 XP) to lock in sequence & facts.",
    ],
    targetMode: "adhd",
  },
  {
    id: "deep",
    title: "Deep Reading Without Eye Strain",
    badge: "Sensory Calm",
    summary:
      "Built for long papers when glare, line-skipping, or restlessness usually breaks your concentration.",
    steps: [
      "Choose Warm Cream (#FAF6EE) or Calm Mint (#EBF5EE) with Lexend font.",
      "Enable the Reading Ruler to anchor your eyes line by line via mouse or ↑/↓.",
      "Turn on Brown Noise in the Focus Timer and set a calm 25-minute sprint.",
    ],
    targetMode: "standard",
  },
  {
    id: "research",
    title: "Breaking Down Complex Research",
    badge: "Big Picture",
    summary:
      "Best for dense STEM or humanities readings packed with unfamiliar terminology and causal chains.",
    steps: [
      "Open Visual Map first to inspect how core concepts push and pull on each other.",
      "Click any node or word in the text for a plain-English ELI12 explanation.",
      "Click Export Study Kit (.md) to save your takeaways, glossary, and map links.",
    ],
    targetMode: "map",
  },
];

const DEMO_ICONS = {
  Neuroscience: Brain,
  History: Landmark,
  "Technical Docs": Cpu,
} as const;

/**
 * Ryze/Linear-inspired animated product landing page for NeuroRead.
 */
export function HeroLanding({
  demos,
  onLaunchDemo,
  onPdfFileSelected,
  pdfLoading = false,
  pdfError = null,
}: HeroLandingProps) {
  const prefersReducedMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [previewTab, setPreviewTab] = useState<PreviewTab>("bionic");
  const [guideTab, setGuideTab] = useState<GuideTab>("cram");

  const activeScenario =
    GUIDE_SCENARIOS.find((s) => s.id === guideTab) ?? GUIDE_SCENARIOS[0];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-20 pb-16 pt-6 sm:gap-24 sm:pt-10">
      {/* Hidden PDF Input shared by Hero & Bottom CTA */}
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

      {/* SECTION 1: HERO + LIVE INTERACTIVE PREVIEW */}
      <section
        aria-labelledby="hero-headline"
        className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8"
      >
        <div className="space-y-6 lg:col-span-6">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--nr-border-strong)] bg-[var(--nr-surface)] px-3.5 py-1 text-xs font-medium text-[var(--nr-muted)]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[var(--nr-accent)]"
              />
              Built for Ryze Hacks 2026 · Accessible Education
            </span>
          </motion.div>

          <h1
            id="hero-headline"
            className="text-4xl font-bold tracking-tight text-balance leading-[1.08] text-[var(--nr-ink)] sm:text-5xl lg:text-[3.35rem]"
          >
            {HEADLINE_WORDS.map((word, idx) => (
              <motion.span
                key={idx}
                initial={
                  prefersReducedMotion ? false : { opacity: 0, y: 14 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.42,
                  delay: prefersReducedMotion ? 0 : 0.05 * idx,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`inline-block mr-[0.26em] ${
                  word === "calm," || word === "focused"
                    ? "text-[var(--nr-accent)]"
                    : ""
                }`}
              >
                {word}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: prefersReducedMotion ? 0 : 0.25 }}
            className="max-w-xl text-base leading-relaxed text-[var(--nr-muted)] sm:text-lg"
          >
            An adaptive study studio that restructures complex PDFs, textbooks,
            and articles for your brain in real time — built for{" "}
            <strong className="font-semibold text-[var(--nr-ink)]">
              ADHD, dyslexia, and multilingual comprehension
            </strong>
            .
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: prefersReducedMotion ? 0 : 0.35 }}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            <button
              type="button"
              onClick={() => onLaunchDemo(demos[0], "standard")}
              className="inline-flex min-h-[3rem] items-center gap-2 rounded-xl bg-[var(--nr-accent)] px-6 py-3 text-sm sm:text-base font-semibold text-[var(--nr-accent-ink)] shadow-sm hover:opacity-90 cursor-pointer transition-opacity"
            >
              Launch Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-busy={pdfLoading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[3rem] items-center gap-2 rounded-xl border border-[var(--nr-border-strong)] bg-[var(--nr-card)] px-5 py-3 text-sm font-semibold text-[var(--nr-ink)] hover:border-[var(--nr-accent)] cursor-pointer transition-colors"
            >
              <Upload className="h-4 w-4 text-[var(--nr-accent)]" aria-hidden="true" />
              {pdfLoading ? "Parsing PDF..." : "Upload PDF"}
            </button>

            <button
              type="button"
              onClick={() => dialogRef.current?.showModal()}
              className="inline-flex min-h-[3rem] items-center gap-1.5 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-4 py-3 text-sm font-medium text-[var(--nr-muted)] hover:border-[var(--nr-accent)] hover:text-[var(--nr-ink)] cursor-pointer transition-colors"
            >
              <Plus className="h-4 w-4 text-[var(--nr-accent)]" aria-hidden="true" />
              Paste Text
            </button>
          </motion.div>

          {pdfError && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-400"
            >
              {pdfError}
            </p>
          )}
        </div>

        {/* Live Interactive Preview Widget */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: prefersReducedMotion ? 0 : 0.2 }}
          className="lg:col-span-6"
        >
          <div className="rounded-3xl border border-[var(--nr-border-strong)] bg-[var(--nr-card)] p-4 sm:p-5 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--nr-border)] pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--nr-ink)]">
                  Live Adaptation Preview
                </span>
                <span className="rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--nr-muted)]">
                  Try clicking modes
                </span>
              </div>
              <span className="text-[11px] font-mono text-[var(--nr-accent)]">
                Neuroscience · Sample
              </span>
            </div>

            {/* Interactive Switcher with layoutId */}
            <div
              role="group"
              aria-label="Live preview reading mode"
              className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-1 sm:grid-cols-4"
            >
              {PREVIEW_TABS.map((tab) => {
                const active = previewTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPreviewTab(tab.id)}
                    className={`relative min-h-[2.2rem] rounded-xl px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? "text-[var(--nr-accent-ink)]"
                        : "text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-preview-tab"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-xl bg-[var(--nr-accent)]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Morphing Preview Surface */}
            <AnimatePresence mode="wait">
              <motion.div
                key={previewTab}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }
                }
                transition={{ duration: 0.2 }}
                className={`relative overflow-hidden rounded-2xl border p-5 transition-colors ${
                  previewTab === "dyslexia"
                    ? "border-[#D6C7AC] bg-[#FAF6EE] text-[#231F1A] font-reader-dyslexic tracking-[0.035em] leading-[1.85]"
                    : "border-[var(--nr-border)] bg-[var(--nr-surface)]/80 text-[var(--nr-ink)] leading-[1.7]"
                }`}
              >
                {previewTab === "dyslexia" && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-[42%] h-12 border-y border-[#9A580C]/40 bg-[#9A580C]/10"
                  />
                )}

                {previewTab === "adhd" ? (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-[var(--nr-accent)]">
                        Card 1 of 3 · ~12s Focus Block
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--nr-sage-soft)] px-2 py-0.5 text-[var(--nr-sage)]">
                        <Flame className="h-3 w-3" aria-hidden="true" />
                        +15 XP
                      </span>
                    </div>
                    <p className="text-sm sm:text-[15px]">
                      <BionicText text={PREVIEW_MICRO_CARD} enabled={true} />
                    </p>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nr-border)]">
                      <div className="h-full w-1/3 rounded-full bg-[var(--nr-accent)]" />
                    </div>
                  </div>
                ) : (
                  <p className="relative z-10 text-sm sm:text-[15px]">
                    <BionicText
                      text={PREVIEW_PARAGRAPH}
                      enabled={previewTab === "bionic"}
                    />
                  </p>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center justify-between text-[11px] text-[var(--nr-muted)]">
              <span>
                {previewTab === "standard" &&
                  "Dense academic formatting before NeuroRead adaptation"}
                {previewTab === "bionic" &&
                  "45% word-fixation bolding anchors ADHD eye saccades"}
                {previewTab === "dyslexia" &&
                  "Lexend font + #FAF6EE cream paper + Reading Ruler"}
                {previewTab === "adhd" &&
                  "Chunked into 2-sentence cards with progress & XP"}
              </span>
              <button
                type="button"
                onClick={() =>
                  onLaunchDemo(
                    demos[0],
                    previewTab === "adhd" ? "adhd" : "standard"
                  )
                }
                className="font-semibold text-[var(--nr-accent)] hover:underline cursor-pointer shrink-0 ml-2"
              >
                Open full mode →
              </button>
            </div>
          </div>
        </motion.div>
      </section>

      {/* SECTION 2: WHO IT'S FOR */}
      <section
        id="who-its-for"
        aria-labelledby="who-heading"
        className="scroll-mt-24 space-y-6"
      >
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="max-w-2xl space-y-2"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--nr-accent)]">
            Who It’s For
          </span>
          <h2
            id="who-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--nr-ink)]"
          >
            Designed for how neurodivergent minds actually process information.
          </h2>
          <p className="text-sm leading-relaxed text-[var(--nr-muted)]">
            Every toggle solves a real barrier in classrooms, PDFs, and technical
            docs — without distracting visual clutter.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {WHO_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.article
                key={card.audience}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: prefersReducedMotion ? 0 : idx * 0.08,
                }}
                whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-6 transition-colors hover:border-[var(--nr-accent)]/50"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] text-[var(--nr-accent)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--nr-sage)]">
                      {card.tag}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[var(--nr-ink)]">
                    {card.audience}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--nr-muted)]">
                    {card.description}
                  </p>
                </div>

                <ul className="space-y-1.5 border-t border-[var(--nr-border)] pt-4 text-xs text-[var(--nr-ink)]">
                  {card.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-[var(--nr-sage)]"
                        aria-hidden="true"
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: HOW IT WORKS */}
      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="scroll-mt-24 space-y-6"
      >
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="max-w-2xl space-y-2"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--nr-accent)]">
            How It Works
          </span>
          <h2
            id="how-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--nr-ink)]"
          >
            From overwhelming PDF to retained knowledge in three calm steps.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {HOW_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: prefersReducedMotion ? 0 : idx * 0.1,
                }}
                className="relative flex flex-col gap-4 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--nr-accent)]">
                    {item.step}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-ink)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-[var(--nr-ink)]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--nr-muted)]">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: CORE STUDIO FEATURES */}
      <section
        id="features"
        aria-labelledby="features-heading"
        className="scroll-mt-24 space-y-6"
      >
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="max-w-2xl space-y-2"
        >
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--nr-accent)]">
            Studio Capabilities
          </span>
          <h2
            id="features-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--nr-ink)]"
          >
            Every accessibility tool in one unified reading workspace.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {STUDIO_FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.4,
                  delay: prefersReducedMotion ? 0 : idx * 0.05,
                }}
                whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                className="flex items-start gap-3.5 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-5"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--nr-accent-soft)] text-[var(--nr-accent)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[var(--nr-ink)]">
                    {feat.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--nr-muted)]">
                    {feat.desc}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* SECTION 5: HOW TO USE IT EFFECTIVELY + FINAL DEMO CTA */}
      <section
        id="guide"
        aria-labelledby="guide-heading"
        className="scroll-mt-24 space-y-10"
      >
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="rounded-3xl border border-[var(--nr-border-strong)] bg-[var(--nr-card)] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--nr-accent)]">
                How to Use It Effectively
              </span>
              <h2
                id="guide-heading"
                className="text-2xl font-bold tracking-tight text-[var(--nr-ink)]"
              >
                Pick a study workflow that matches your energy today.
              </h2>
            </div>

            {/* Interactive Guide Tabs with layoutId */}
            <div
              role="group"
              aria-label="Study workflow scenarios"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-1"
            >
              {GUIDE_SCENARIOS.map((scenario) => {
                const active = guideTab === scenario.id;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGuideTab(scenario.id)}
                    className={`relative min-h-[2.25rem] rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? "text-[var(--nr-accent-ink)]"
                        : "text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="guide-scenario-tab"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-xl bg-[var(--nr-accent)]"
                      />
                    )}
                    <span className="relative z-10">{scenario.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeScenario.id}
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }
              }
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 gap-6 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-5 sm:p-6 lg:grid-cols-12"
            >
              <div className="space-y-3 lg:col-span-5">
                <span className="inline-flex rounded-full border border-[var(--nr-sage)]/40 bg-[var(--nr-sage-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--nr-sage)]">
                  {activeScenario.badge}
                </span>
                <h3 className="text-xl font-bold text-[var(--nr-ink)]">
                  {activeScenario.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--nr-muted)]">
                  {activeScenario.summary}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onLaunchDemo(demos[0], activeScenario.targetMode)
                  }
                  className="inline-flex min-h-[2.5rem] items-center gap-2 rounded-xl bg-[var(--nr-accent)] px-4 py-2 text-xs font-semibold text-[var(--nr-accent-ink)] hover:opacity-90 cursor-pointer"
                >
                  Try this workflow now
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <ol className="space-y-3 lg:col-span-7">
                {activeScenario.steps.map((stepText, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-3.5 text-sm text-[var(--nr-ink)]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--nr-accent-soft)] text-xs font-bold text-[var(--nr-accent)]">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{stepText}</span>
                  </li>
                ))}
              </ol>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Final Instant Demo Picker CTA */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="rounded-3xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[var(--nr-ink)]">
                Jump straight into a curated demo lecture
              </h2>
              <p className="text-xs text-[var(--nr-muted)]">
                Preloaded with Bionic text, ELI12 glossary, quizzes, and an
                Obsidian concept graph
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.showModal()}
                className="inline-flex min-h-[2.35rem] items-center gap-1.5 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nr-ink)] hover:border-[var(--nr-accent)] cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-[var(--nr-accent)]" aria-hidden="true" />
                Paste Custom Text
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[2.35rem] items-center gap-1.5 rounded-xl border border-[var(--nr-accent)]/40 bg-[var(--nr-accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nr-accent)] hover:bg-[var(--nr-accent)] hover:text-[var(--nr-accent-ink)] cursor-pointer transition-colors"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {demos.map((demo) => {
              const Icon =
                DEMO_ICONS[demo.category as keyof typeof DEMO_ICONS] ??
                FileText;
              return (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => onLaunchDemo(demo, "standard")}
                  className="group flex flex-col justify-between gap-3 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-4 text-left hover:border-[var(--nr-accent)] cursor-pointer transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2.5 py-0.5 font-semibold text-[var(--nr-accent)]">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {demo.category}
                      </span>
                      <span className="text-[var(--nr-muted)]">
                        {demo.cards.length} cards
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[var(--nr-ink)] group-hover:text-[var(--nr-accent)] transition-colors">
                      {demo.title}
                    </h3>
                    <p className="line-clamp-2 text-xs text-[var(--nr-muted)]">
                      {demo.summary}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--nr-accent)]">
                    Open in Studio
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>
      </section>

      <PasteTextDialog
        dialogRef={dialogRef}
        onCreateDocument={(doc) => onLaunchDemo(doc, "standard")}
      />
    </div>
  );
}
