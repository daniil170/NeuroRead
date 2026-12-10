"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Sparkles,
  Timer,
} from "lucide-react";
import { QuizCard } from "@/components/modes/QuizCard";
import { BionicText } from "@/components/reader/BionicText";
import { DyslexiaWrapper } from "@/components/reader/DyslexiaWrapper";
import type { AccessibilitySettings, ReaderDocument } from "@/types/reader";

interface AdhdCardDeckProps {
  document: ReaderDocument;
  settings: AccessibilitySettings;
  activeCardIndex: number;
  onCardIndexChange: (index: number) => void;
  activeSentenceIndex?: number | null;
  activeWordCharOffset?: number | null;
  onWordClick?: (word: string, rect: DOMRect) => void;
}

/**
 * ADHD Focus Mode: presents 2-3 sentence micro-cards one step at a time with
 * a top progress bar and interactive mini-quizzes after every 3 cards.
 */
export function AdhdCardDeck({
  document,
  settings,
  activeCardIndex,
  onCardIndexChange,
  activeSentenceIndex = null,
  activeWordCharOffset = null,
  onWordClick,
}: AdhdCardDeckProps) {
  const [showingQuizForIndex, setShowingQuizForIndex] = useState<number | null>(
    null
  );
  const [completedQuizIds, setCompletedQuizIds] = useState<Set<string>>(
    () => new Set()
  );
  const [streak, setStreak] = useState(0);

  const cards = document.cards;
  const totalCards = cards.length;
  const safeIndex = Math.min(activeCardIndex, Math.max(0, totalCards - 1));
  const currentCard = cards[safeIndex];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  if (!currentCard) {
    return (
      <div className="rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-8 text-center text-sm text-[var(--nr-muted)]">
        No micro-cards available for this passage.
      </div>
    );
  }

  const pendingQuiz =
    showingQuizForIndex !== null
      ? document.quizzes.find((q) => q.afterCardIndex === showingQuizForIndex)
      : undefined;

  const progressPercent = Math.round(((safeIndex + 1) / totalCards) * 100);
  const isLastCard = safeIndex === totalCards - 1;

  function goNext() {
    if (showingQuizForIndex !== null) {
      setShowingQuizForIndex(null);
      if (safeIndex < totalCards - 1) {
        onCardIndexChange(safeIndex + 1);
      }
      return;
    }

    const checkpoint = document.quizzes.find(
      (q) => q.afterCardIndex === safeIndex && !completedQuizIds.has(q.id)
    );
    if (checkpoint) {
      setShowingQuizForIndex(safeIndex);
      return;
    }

    if (safeIndex < totalCards - 1) {
      onCardIndexChange(safeIndex + 1);
    }
  }

  function goPrev() {
    if (showingQuizForIndex !== null) {
      setShowingQuizForIndex(null);
      return;
    }
    if (safeIndex > 0) {
      onCardIndexChange(safeIndex - 1);
    }
  }

  return (
    <div className="space-y-4">
      {/* Progress & dopamine bar */}
      <div className="rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-4 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="text-[var(--nr-ink)]">
              Card {safeIndex + 1} of {totalCards}
            </span>
            <span className="text-[var(--nr-muted)]">·</span>
            <span className="inline-flex items-center gap-1 text-[var(--nr-muted)]">
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />~
              {currentCard.estimatedSeconds}s focus block
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--nr-border)] bg-[var(--nr-card)] px-2.5 py-0.5 text-amber-600 dark:text-amber-400">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {streak} streak
            </span>
            <span className="font-mono text-[var(--nr-accent)]">
              {progressPercent}%
            </span>
          </div>
        </div>

        <progress
          max={totalCards}
          value={safeIndex + 1}
          aria-label="Reading progress through micro-cards"
          className="h-2.5 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-[var(--nr-border)] [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[var(--nr-accent)] [&::-moz-progress-bar]:bg-[var(--nr-accent)]"
        />

        {/* Step dots for instant jump */}
        <div
          className="flex flex-wrap items-center gap-1.5 pt-1"
          role="group"
          aria-label="Jump to micro-card"
        >
          {cards.map((card, idx) => {
            const active = idx === safeIndex && !pendingQuiz;
            const passed = idx < safeIndex;
            const hasQuizAfter = document.quizzes.some(
              (q) => q.afterCardIndex === idx
            );

            return (
              <button
                key={card.id}
                type="button"
                aria-label={`Go to card ${idx + 1}${hasQuizAfter ? " (checkpoint follows)" : ""}`}
                aria-current={active ? "step" : undefined}
                onClick={() => {
                  setShowingQuizForIndex(null);
                  onCardIndexChange(idx);
                }}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  active
                    ? "w-7 bg-[var(--nr-accent)]"
                    : passed
                      ? "w-2.5 bg-[var(--nr-accent)]/55"
                      : "w-2.5 bg-[var(--nr-border)] hover:bg-[var(--nr-muted)]"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Active Quiz Checkpoint OR Micro-Card */}
      {pendingQuiz ? (
        <QuizCard
          key={pendingQuiz.id}
          quiz={pendingQuiz}
          onAnswered={(correct) => {
            setCompletedQuizIds((prev) => new Set(prev).add(pendingQuiz.id));
            if (correct) setStreak((s) => s + 1);
          }}
          onContinue={() => {
            setCompletedQuizIds((prev) => new Set(prev).add(pendingQuiz.id));
            setShowingQuizForIndex(null);
            if (!isLastCard) {
              onCardIndexChange(safeIndex + 1);
            }
          }}
          continueLabel={isLastCard ? "Finish Deck" : "Continue to Next Card"}
        />
      ) : (
        <DyslexiaWrapper settings={settings}>
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--nr-border)] pb-3 text-xs font-medium text-[var(--nr-muted)]">
              <span className="inline-flex items-center gap-1.5 text-[var(--nr-accent)] font-semibold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {document.title}
              </span>
              {currentCard.keyTakeaway && (
                <span className="rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2.5 py-0.5">
                  Focus: {currentCard.keyTakeaway}
                </span>
              )}
            </div>

            <div className="min-h-[8rem] py-2 text-[var(--nr-ink)]">
              {currentCard.sentences.map((sentence, sIdx) => {
                const isActive = activeSentenceIndex === sIdx;
                return (
                  <React.Fragment key={sIdx}>
                    <BionicText
                      text={sentence}
                      enabled={settings.bionicEnabled}
                      isActiveSentence={isActive}
                      activeWordCharOffset={
                        isActive ? activeWordCharOffset : null
                      }
                      onWordClick={onWordClick}
                    />
                    {sIdx < currentCard.sentences.length - 1 ? " " : ""}
                  </React.Fragment>
                );
              })}
            </div>

            {isLastCard &&
              completedQuizIds.size === document.quizzes.length && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  You completed all {totalCards} micro-cards! Try switching to
                  Visual Map to review how these concepts connect.
                </div>
              )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--nr-border)] pt-4">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={goPrev}
                className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-4 py-2 text-sm font-semibold text-[var(--nr-ink)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:border-[var(--nr-accent)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>

              <span className="hidden text-xs text-[var(--nr-muted)] sm:inline">
                Tip: Use ← / → arrow keys to step through cards
              </span>

              <button
                type="button"
                onClick={goNext}
                disabled={
                  isLastCard &&
                  !document.quizzes.some(
                    (q) =>
                      q.afterCardIndex === safeIndex &&
                      !completedQuizIds.has(q.id)
                  )
                }
                className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-xl bg-[var(--nr-accent)] px-5 py-2 text-sm font-semibold text-[var(--nr-accent-ink)] shadow-sm disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:opacity-95"
              >
                {isLastCard &&
                document.quizzes.some(
                  (q) =>
                    q.afterCardIndex === safeIndex &&
                    !completedQuizIds.has(q.id)
                )
                  ? "Take Final Quiz"
                  : isLastCard
                    ? "Deck Complete"
                    : "Next Card"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </DyslexiaWrapper>
      )}
    </div>
  );
}
