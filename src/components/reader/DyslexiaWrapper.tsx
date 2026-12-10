"use client";

import React, { useRef } from "react";
import type { AccessibilitySettings } from "@/types/reader";
import { ReadingRuler } from "@/components/reader/ReadingRuler";

interface DyslexiaWrapperProps {
  settings: AccessibilitySettings;
  children: React.ReactNode;
  className?: string;
}

const FONT_CLASS_MAP = {
  sans: "font-reader-sans",
  dyslexic: "font-reader-dyslexic",
  mono: "font-reader-mono",
} as const;

/**
 * Applies typography spacing, dyslexia-friendly font stacks, optimal reading line measure,
 * and hosts the optional Reading Ruler focus band.
 */
export function DyslexiaWrapper({
  settings,
  children,
  className = "",
}: DyslexiaWrapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      className={`nr-theme-transition relative rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-6 sm:p-10 shadow-sm ${FONT_CLASS_MAP[settings.font]} ${className}`}
      style={{
        fontSize: `${settings.fontSizeRem}rem`,
        lineHeight: settings.lineHeight,
        letterSpacing: `${settings.letterSpacingEm}em`,
      }}
    >
      <ReadingRuler enabled={settings.rulerEnabled} containerRef={containerRef} />
      {settings.rulerEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-3 z-20 rounded-full border border-[var(--nr-border)] bg-[var(--nr-card)]/90 px-2.5 py-0.5 text-[11px] font-medium text-[var(--nr-muted)] shadow-xs"
        >
          Reading Ruler · Move mouse or ↑ / ↓
        </div>
      )}
      <div className="relative z-0 mx-auto max-w-[65ch] text-pretty">
        {children}
      </div>
    </div>
  );
}
