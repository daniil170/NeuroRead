"use client";

import React, { useMemo } from "react";
import { parseBionicText } from "@/lib/bionic";

interface BionicTextProps {
  text: string;
  enabled: boolean;
  isActiveSentence?: boolean;
  activeWordCharOffset?: number | null;
  onWordClick?: (word: string, rect: DOMRect) => void;
  className?: string;
}

/**
 * Renders text with optional Bionic Reading fixation bolding,
 * interactive word lookup, and TTS word-level highlight support.
 */
export function BionicText({
  text,
  enabled,
  isActiveSentence = false,
  activeWordCharOffset = null,
  onWordClick,
  className = "",
}: BionicTextProps) {
  const tokensWithOffsets = useMemo(() => {
    const segments = parseBionicText(text);
    const result: {
      segment: (typeof segments)[number];
      start: number;
      end: number;
    }[] = [];
    let offset = 0;

    for (const segment of segments) {
      const start = offset;
      const end = offset + segment.raw.length;
      offset = end;
      result.push({ segment, start, end });
    }

    return result;
  }, [text]);

  return (
    <span
      className={`${
        isActiveSentence
          ? "rounded-md bg-[var(--nr-accent-soft)] px-1 py-0.5 box-decoration-clone"
          : ""
      } ${className}`}
    >
      {tokensWithOffsets.map(({ segment, start, end }, idx) => {
        if (segment.isWhitespace) {
          return <React.Fragment key={idx}>{segment.raw}</React.Fragment>;
        }

        const isSpokenWord =
          activeWordCharOffset !== null &&
          activeWordCharOffset >= start &&
          activeWordCharOffset < end;

        const cleanWord = `${segment.boldPart}${segment.restPart}`;
        const canLookup = Boolean(onWordClick && cleanWord.length >= 3);

        const content = enabled ? (
          <>
            {segment.leadingPunctuation}
            <strong className="font-bold tracking-tight">
              {segment.boldPart}
            </strong>
            <span className="opacity-85">{segment.restPart}</span>
            {segment.trailingPunctuation}
          </>
        ) : (
          segment.raw
        );

        if (!canLookup && !isSpokenWord) {
          return <React.Fragment key={idx}>{content}</React.Fragment>;
        }

        return (
          <span
            key={idx}
            onClick={
              canLookup
                ? (e) => {
                    // Do not trigger word lookup when user dragged a text selection
                    const selection = window.getSelection()?.toString().trim();
                    if (selection && selection.length > cleanWord.length + 2) {
                      return;
                    }
                    onWordClick?.(
                      cleanWord,
                      e.currentTarget.getBoundingClientRect()
                    );
                  }
                : undefined
            }
            className={`${
              canLookup
                ? "cursor-pointer rounded-sm transition-colors hover:bg-[var(--nr-accent-soft)] hover:underline hover:decoration-[var(--nr-accent)]/50 hover:underline-offset-4"
                : ""
            } ${
              isSpokenWord
                ? "rounded-sm bg-[var(--nr-accent)] text-[var(--nr-accent-ink)] px-0.5"
                : ""
            }`}
          >
            {content}
          </span>
        );
      })}
    </span>
  );
}
