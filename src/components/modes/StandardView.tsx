"use client";

import React, { useMemo } from "react";
import { BookOpen, Clock, Sparkles } from "lucide-react";
import { BionicText } from "@/components/reader/BionicText";
import { DyslexiaWrapper } from "@/components/reader/DyslexiaWrapper";
import { splitIntoSentences } from "@/lib/textChunker";
import type { AccessibilitySettings, ReaderDocument } from "@/types/reader";

interface StandardViewProps {
  document: ReaderDocument;
  settings: AccessibilitySettings;
  activeSentenceIndex?: number | null;
  activeWordCharOffset?: number | null;
  onWordClick?: (word: string, rect: DOMRect) => void;
}

/**
 * Calm editorial reading view with paragraph chunking, dyslexia-friendly typography,
 * Bionic Reading, and synced sentence/word highlight hooks.
 */
export function StandardView({
  document,
  settings,
  activeSentenceIndex = null,
  activeWordCharOffset = null,
  onWordClick,
}: StandardViewProps) {
  const paragraphsWithIndices = useMemo(() => {
    const rawParagraphs = document.content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const result: { text: string; globalIndex: number }[][] = [];
    let sentenceCounter = 0;

    for (const paragraph of rawParagraphs) {
      const sentences: { text: string; globalIndex: number }[] = [];
      for (const sentence of splitIntoSentences(paragraph)) {
        sentences.push({ text: sentence, globalIndex: sentenceCounter });
        sentenceCounter += 1;
      }
      result.push(sentences);
    }

    return result;
  }, [document.content]);

  return (
    <DyslexiaWrapper settings={settings}>
      <article aria-labelledby="reader-article-title" className="space-y-6">
        <header className="space-y-3 border-b border-[var(--nr-border)] pb-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--nr-muted)]">
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2.5 py-0.5 text-[var(--nr-accent)]">
              <BookOpen className="h-3 w-3" aria-hidden="true" />
              {document.category}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {document.readingTimeMinutes} min read
            </span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Click any word or highlight text to simplify
            </span>
          </div>

          <h2
            id="reader-article-title"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-balance text-[var(--nr-ink)]"
          >
            {document.title}
          </h2>

          <p className="rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)]/70 p-3.5 text-sm leading-relaxed text-[var(--nr-muted)]">
            <strong className="font-semibold text-[var(--nr-ink)]">
              TL;DR:{" "}
            </strong>
            {document.summary}
          </p>
        </header>

        <div className="space-y-5">
          {paragraphsWithIndices.map((sentences, pIdx) => (
            <p key={pIdx} className="text-[var(--nr-ink)]">
              {sentences.map((sentence, sIdx) => {
                const isActive = activeSentenceIndex === sentence.globalIndex;
                return (
                  <React.Fragment key={sentence.globalIndex}>
                    <BionicText
                      text={sentence.text}
                      enabled={settings.bionicEnabled}
                      isActiveSentence={isActive}
                      activeWordCharOffset={
                        isActive ? activeWordCharOffset : null
                      }
                      onWordClick={onWordClick}
                    />
                    {sIdx < sentences.length - 1 ? " " : ""}
                  </React.Fragment>
                );
              })}
            </p>
          ))}
        </div>
      </article>
    </DyslexiaWrapper>
  );
}
