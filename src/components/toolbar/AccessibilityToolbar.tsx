"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Eye,
  Languages,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Type,
} from "lucide-react";
import { LabeledSlider, ToggleButton } from "@/components/ui/AccessibleControls";
import type {
  AccessibilitySettings,
  ReaderFont,
  ReaderTheme,
  TargetLanguage,
} from "@/types/reader";

interface AccessibilityToolbarProps {
  settings: AccessibilitySettings;
  onChange: (next: AccessibilitySettings) => void;
}

const THEME_OPTIONS: {
  id: ReaderTheme;
  label: string;
  swatch: string;
  ring: string;
}[] = [
  { id: "white", label: "White", swatch: "#FFFFFF", ring: "#CBD5E1" },
  { id: "cream", label: "Cream", swatch: "#FAF6EE", ring: "#D6C7AC" },
  { id: "mint", label: "Mint", swatch: "#EBF5EE", ring: "#9ED0B1" },
  { id: "dark", label: "Dark", swatch: "#111418", ring: "#475569" },
];

const FONT_OPTIONS: { id: ReaderFont; label: string; hint: string }[] = [
  { id: "sans", label: "Sans", hint: "Standard clean sans-serif" },
  { id: "dyslexic", label: "Lexend", hint: "Dyslexia-friendly wide spacing" },
  { id: "mono", label: "Mono", hint: "Fixed-width technical font" },
];

const LANGUAGES: TargetLanguage[] = [
  "Spanish",
  "French",
  "German",
  "Russian",
  "Mandarin",
  "Arabic",
];

/**
 * Real-time accessibility toolbar for stress-free reading customization.
 * Implements ARIA toolbar semantics and roving-tabindex fallback for browsers without native focusgroup.
 */
export function AccessibilityToolbar({
  settings,
  onChange,
}: AccessibilityToolbarProps) {
  const [spacingOpen, setSpacingOpen] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = toolbarRef.current;
    if (!bar) return;
    if ("focusGroup" in HTMLElement.prototype) return;

    const getItems = () =>
      Array.from(
        bar.querySelectorAll<HTMLButtonElement>("button:not([disabled])")
      );

    const items = getItems();
    items.forEach((btn, idx) => {
      btn.tabIndex = idx === 0 ? 0 : -1;
    });

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLButtonElement | null;
      const currentItems = getItems();
      if (target && currentItems.includes(target)) {
        currentItems.forEach((btn) => {
          btn.tabIndex = btn === target ? 0 : -1;
        });
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") {
        return;
      }
      const currentItems = getItems();
      const activeIdx = currentItems.indexOf(
        document.activeElement as HTMLButtonElement
      );
      if (activeIdx === -1) return;

      e.preventDefault();
      let nextIdx = activeIdx;
      if (e.key === "ArrowRight") nextIdx = (activeIdx + 1) % currentItems.length;
      if (e.key === "ArrowLeft")
        nextIdx = (activeIdx - 1 + currentItems.length) % currentItems.length;
      if (e.key === "Home") nextIdx = 0;
      if (e.key === "End") nextIdx = currentItems.length - 1;

      currentItems[nextIdx]?.focus();
    };

    bar.addEventListener("focusin", handleFocusIn);
    bar.addEventListener("keydown", handleKeyDown);
    return () => {
      bar.removeEventListener("focusin", handleFocusIn);
      bar.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const update = <K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K]
  ) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <section
      aria-label="Reading accessibility settings"
      className="nr-theme-transition rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)]/90 p-3 shadow-sm backdrop-blur-md"
    >
      <div
        ref={toolbarRef}
        role="toolbar"
        aria-label="Accessibility controls"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        {/* Background theme selector */}
        <div
          role="group"
          aria-label="Background theme"
          className="flex items-center gap-1.5"
        >
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[var(--nr-muted)]">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Theme
          </span>
          {THEME_OPTIONS.map((t) => {
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                aria-label={`${t.label} background theme`}
                onClick={() => update("theme", t.id)}
                className={`inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? "border-[var(--nr-accent)] bg-[var(--nr-card)] text-[var(--nr-ink)] ring-2 ring-[var(--nr-accent)]/25"
                    : "border-[var(--nr-border)] bg-[var(--nr-card)]/70 text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 rounded-full border"
                  style={{
                    backgroundColor: t.swatch,
                    borderColor: t.ring,
                  }}
                />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <span
          role="separator"
          aria-orientation="vertical"
          className="hidden h-6 w-px bg-[var(--nr-border)] lg:inline-block"
        />

        {/* Font family group */}
        <div
          role="group"
          aria-label="Font family"
          className="flex items-center gap-1.5"
        >
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[var(--nr-muted)]">
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            Font
          </span>
          {FONT_OPTIONS.map((f) => {
            const active = settings.font === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                title={f.hint}
                onClick={() => update("font", f.id)}
                className={`inline-flex min-h-[2.25rem] items-center rounded-xl border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? "border-[var(--nr-accent)] bg-[var(--nr-accent-soft)] text-[var(--nr-accent)] font-semibold"
                    : "border-[var(--nr-border)] bg-[var(--nr-card)]/70 text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <span
          role="separator"
          aria-orientation="vertical"
          className="hidden h-6 w-px bg-[var(--nr-border)] lg:inline-block"
        />

        {/* Focus & typography toggles */}
        <div
          role="group"
          aria-label="Focus tools"
          className="flex flex-wrap items-center gap-2"
        >
          <ToggleButton
            pressed={settings.bionicEnabled}
            onToggle={() => update("bionicEnabled", !settings.bionicEnabled)}
            label="Bionic Reading"
            description="Bold first 45% of each word for ADHD focus"
            icon={<Sparkles className="h-3.5 w-3.5" />}
          />
          <ToggleButton
            pressed={settings.rulerEnabled}
            onToggle={() => update("rulerEnabled", !settings.rulerEnabled)}
            label="Reading Ruler"
            description="Highlight active line and dim surroundings"
            icon={<Ruler className="h-3.5 w-3.5" />}
          />
          <button
            type="button"
            aria-expanded={spacingOpen}
            aria-controls="typography-spacing-panel"
            onClick={() => setSpacingOpen((prev) => !prev)}
            className={`inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
              spacingOpen
                ? "border-[var(--nr-accent)] bg-[var(--nr-accent-soft)] text-[var(--nr-accent)]"
                : "border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-ink)] hover:border-[var(--nr-accent)]/50"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Spacing</span>
          </button>
        </div>
      </div>

      {/* Expandable spacing & language controls */}
      {spacingOpen && (
        <div
          id="typography-spacing-panel"
          className="mt-3 grid grid-cols-1 gap-4 border-t border-[var(--nr-border)] pt-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <LabeledSlider
            label="Font Size"
            min={0.95}
            max={1.55}
            step={0.05}
            value={settings.fontSizeRem}
            displayValue={`${Math.round(settings.fontSizeRem * 16)}px`}
            onChange={(val) => update("fontSizeRem", val)}
          />
          <LabeledSlider
            label="Line Height"
            min={1.4}
            max={2.2}
            step={0.1}
            value={settings.lineHeight}
            displayValue={settings.lineHeight.toFixed(1)}
            onChange={(val) => update("lineHeight", val)}
          />
          <LabeledSlider
            label="Letter Spacing"
            min={0}
            max={0.12}
            step={0.01}
            value={settings.letterSpacingEm}
            displayValue={`${settings.letterSpacingEm.toFixed(2)}em`}
            onChange={(val) => update("letterSpacingEm", val)}
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="target-language-select"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--nr-ink)]"
            >
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              Translate To
            </label>
            <select
              id="target-language-select"
              value={settings.targetLanguage}
              onChange={(e) =>
                update("targetLanguage", e.target.value as TargetLanguage)
              }
              className="min-h-[2.25rem] rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] px-2.5 py-1 text-sm text-[var(--nr-ink)]"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </section>
  );
}
