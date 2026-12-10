"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Gauge,
  Sparkles,
  Timer,
  Trophy,
  Zap,
} from "lucide-react";
import { QuizCard } from "@/components/modes/QuizCard";
import { RecallQuestPanel } from "@/components/modes/RecallQuestPanel";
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

function getFlowStage(xp: number): { label: string; nextAt: number } {
  if (xp >= 240) return { label: "Mastery Flow", nextAt: 300 };
  if (xp >= 140) return { label: "Deep Flow", nextAt: 240 };
  if (xp >= 60) return { label: "Locked In", nextAt: 140 };
  return { label: "Warm-Up", nextAt: 60 };
}

/**
 * ADHD Focus Mode: tactile spring-animated micro-cards with swipe gestures,
 * stacked depth cards, Focus XP & Flow Meter, inline quizzes, and AI Recall Quests.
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
  const prefersReducedMotion = useReducedMotion();
  const [direction, setDirection] = useState(1);
  const [showingQuizForIndex, setShowingQuizForIndex] = useState<number | null>(
    null
  );
  const [showRecallQuest, setShowRecallQuest] = useState(false);
  const [completedQuizIds, setCompletedQuizIds] = useState<Set<string>>(
    () => new Set()
  );
  const [visitedCardIds, setVisitedCardIds] = useState<Set<string>>(() =>
    document.cards[0] ? new Set([document.cards[0].id]) : new Set()
  );
  const [xp, setXp] = useState(15);
  const [streak, setStreak] = useState(0);

  const cards = document.cards;
  const totalCards = cards.length;
  const safeIndex = Math.min(activeCardIndex, Math.max(0, totalCards - 1));
  const currentCard = cards[safeIndex];

  const markCardVisited = (idx: number) => {
    const card = cards[idx];
    if (!card) return;
    setVisitedCardIds((prev) => {
      if (prev.has(card.id)) return prev;
      const next = new Set(prev);
      next.add(card.id);
      setXp((currentXp) => currentXp + 15);
      return next;
    });
  };

  function goToCard(nextIdx: number) {
    setDirection(nextIdx >= safeIndex ? 1 : -1);
    markCardVisited(nextIdx);
    onCardIndexChange(nextIdx);
  }

  function goNext() {
    if (showingQuizForIndex !== null) {
      setShowingQuizForIndex(null);
      if (safeIndex < totalCards - 1) {
        goToCard(safeIndex + 1);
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
      goToCard(safeIndex + 1);
    }
  }

  function goPrev() {
    if (showingQuizForIndex !== null) {
      setShowingQuizForIndex(null);
      return;
    }
    if (safeIndex > 0) {
      goToCard(safeIndex - 1);
    }
  }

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
  const flow = getFlowStage(xp);
  const flowPercent = Math.min(100, Math.round((xp / flow.nextAt) * 100));

  return (
    <div className="space-y-4">
      {/* Focus XP, Flow Meter & Progress Header */}
      <div className="rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[var(--nr-ink)]">
              Card {safeIndex + 1} of {totalCards}
            </span>
            <span className="text-[var(--nr-muted)]">·</span>
            <span className="inline-flex items-center gap-1 text-[var(--nr-muted)]">
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />~
              {currentCard.estimatedSeconds}s focus block
            </span>
            <span className="hidden sm:inline text-[var(--nr-muted)]">·</span>
            <span className="hidden sm:inline text-[var(--nr-muted)]">
              {visitedCardIds.size}/{totalCards} read
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--nr-border)] bg-[var(--nr-card)] px-2.5 py-0.5 text-[var(--nr-accent)]">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              {xp} XP
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--nr-border)] bg-[var(--nr-card)] px-2.5 py-0.5 text-[var(--nr-sage)]">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {streak} streak
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--nr-accent)]/35 bg-[var(--nr-accent-soft)] px-2.5 py-0.5 text-[var(--nr-accent)]">
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              {flow.label}
            </span>
          </div>
        </div>

        {/* Dual progress: Deck progress + Flow Meter */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[var(--nr-muted)]">
              <span>Deck Progress</span>
              <span className="font-mono text-[var(--nr-ink)]">
                {progressPercent}%
              </span>
            </div>
            <progress
              max={totalCards}
              value={safeIndex + 1}
              aria-label="Reading progress through micro-cards"
              className="h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-[var(--nr-border)] [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[var(--nr-accent)] [&::-moz-progress-bar]:bg-[var(--nr-accent)]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[var(--nr-muted)]">
              <span>Flow Meter ({flow.label})</span>
              <span className="font-mono text-[var(--nr-sage)]">
                {xp}/{flow.nextAt} XP
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--nr-border)]">
              <motion.div
                className="h-full rounded-full bg-[var(--nr-sage)]"
                initial={false}
                animate={{ width: `${flowPercent}%` }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.35 }}
              />
            </div>
          </div>
        </div>

        {/* Step dots + Recall Quest launcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Jump to micro-card"
          >
            {cards.map((card, idx) => {
              const active = idx === safeIndex && !pendingQuiz && !showRecallQuest;
              const passed = visitedCardIds.has(card.id) && idx !== safeIndex;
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
                    setShowRecallQuest(false);
                    goToCard(idx);
                  }}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    active
                      ? "w-7 bg-[var(--nr-accent)]"
                      : passed
                        ? "w-2.5 bg-[var(--nr-accent)]/55"
                        : "w-2.5 bg-[var(--nr-border-strong)] hover:bg-[var(--nr-muted)]"
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setShowingQuizForIndex(null);
              setShowRecallQuest((prev) => !prev);
            }}
            className="inline-flex min-h-[2rem] items-center gap-1.5 rounded-xl border border-[var(--nr-accent)]/40 bg-[var(--nr-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--nr-accent)] hover:bg-[var(--nr-accent)] hover:text-[var(--nr-accent-ink)] cursor-pointer transition-colors"
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            {showRecallQuest ? "Back to Cards" : "AI Recall Quest"}
          </button>
        </div>
      </div>

      {/* Main Deck Area: Recall Quest OR Quiz OR Stacked Framer-Motion Card */}
      {showRecallQuest ? (
        <RecallQuestPanel
          document={document}
          onXpEarned={(earned) => {
            setXp((prev) => prev + earned);
            setStreak((s) => s + 1);
          }}
          onClose={() => setShowRecallQuest(false)}
        />
      ) : pendingQuiz ? (
        <QuizCard
          key={pendingQuiz.id}
          quiz={pendingQuiz}
          onAnswered={(correct) => {
            setCompletedQuizIds((prev) => new Set(prev).add(pendingQuiz.id));
            if (correct) {
              setStreak((s) => s + 1);
              setXp((prev) => prev + 30);
            }
          }}
          onContinue={() => {
            setCompletedQuizIds((prev) => new Set(prev).add(pendingQuiz.id));
            setShowingQuizForIndex(null);
            if (!isLastCard) {
              goToCard(safeIndex + 1);
            }
          }}
          continueLabel={isLastCard ? "Finish Deck" : "Continue to Next Card"}
        />
      ) : (
        <div className="relative pb-4">
          {/* Background stacked card depth effect */}
          {safeIndex < totalCards - 1 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 bottom-1 top-3 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] opacity-70"
            />
          )}
          {safeIndex < totalCards - 2 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 bottom-0 top-5 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] opacity-45"
            />
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentCard.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 36, scale: 0.985 }
              }
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: -direction * 36, scale: 0.985 }
              }
              transition={{
                type: "spring",
                stiffness: 320,
                damping: 28,
                duration: prefersReducedMotion ? 0.1 : undefined,
              }}
              drag={prefersReducedMotion ? false : "x"}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x < -75 && !isLastCard) {
                  goNext();
                } else if (info.offset.x > 75 && safeIndex > 0) {
                  goPrev();
                }
              }}
              className="relative z-10"
            >
              <DyslexiaWrapper settings={settings}>
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--nr-border)] pb-3 text-xs font-medium text-[var(--nr-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--nr-accent)]">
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

                  {isLastCard && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--nr-sage)]/45 bg-[var(--nr-sage-soft)] p-3.5 text-sm">
                      <div className="flex items-center gap-2 font-medium text-[var(--nr-ink)]">
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[var(--nr-sage)]"
                          aria-hidden="true"
                        />
                        Deck finished! Ready to lock it in with an AI Recall
                        Quest?
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowRecallQuest(true)}
                        className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl bg-[var(--nr-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nr-accent-ink)] cursor-pointer hover:opacity-90"
                      >
                        <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                        Launch Quest (+150 XP)
                      </button>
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
                      Swipe card or use ← / → keys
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
                        ? "Take Focus Check"
                        : isLastCard
                          ? "Deck Complete"
                          : "Next Card"}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </DyslexiaWrapper>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
