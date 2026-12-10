"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, HelpCircle, RotateCcw, XCircle } from "lucide-react";
import type { QuizQuestion } from "@/types/reader";

interface QuizCardProps {
  quiz: QuizQuestion;
  onAnswered?: (correct: boolean) => void;
  onContinue: () => void;
  continueLabel?: string;
}

/**
 * Interactive 1-question focus checkpoint appearing after every 3 micro-cards
 * to reinforce comprehension and provide immediate dopamine feedback.
 */
export function QuizCard({
  quiz,
  onAnswered,
  onContinue,
  continueLabel = "Next Micro-Card",
}: QuizCardProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const hasAnswered = selectedIdx !== null;
  const isCorrect = selectedIdx === quiz.correctIndex;

  const handleSelect = (idx: number) => {
    if (hasAnswered) return;
    setSelectedIdx(idx);
    onAnswered?.(idx === quiz.correctIndex);
  };

  return (
    <section
      aria-labelledby={`quiz-title-${quiz.id}`}
      className="rounded-2xl border-2 border-[var(--nr-accent)]/40 bg-[var(--nr-card)] p-6 sm:p-8 shadow-md space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nr-accent-soft)] px-3 py-1 text-xs font-bold text-[var(--nr-accent)]">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Focus Check
        </span>
        {hasAnswered && isCorrect && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            +1 Focus Streak!
          </span>
        )}
      </div>

      <h3
        id={`quiz-title-${quiz.id}`}
        className="text-lg sm:text-xl font-bold leading-snug text-[var(--nr-ink)]"
      >
        {quiz.question}
      </h3>

      <div className="space-y-2.5" role="group" aria-label="Answer choices">
        {quiz.options.map((option, idx) => {
          const chosen = selectedIdx === idx;
          const correctOption = idx === quiz.correctIndex;

          let stateStyles =
            "border-[var(--nr-border)] bg-[var(--nr-surface)]/60 hover:border-[var(--nr-accent)]";
          if (hasAnswered) {
            if (correctOption) {
              stateStyles =
                "border-emerald-500 bg-emerald-500/12 text-[var(--nr-ink)] font-semibold";
            } else if (chosen) {
              stateStyles =
                "border-rose-500 bg-rose-500/12 text-[var(--nr-ink)]";
            } else {
              stateStyles = "border-[var(--nr-border)] opacity-60";
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={hasAnswered}
              onClick={() => handleSelect(idx)}
              className={`flex w-full min-h-[3rem] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm sm:text-base transition-colors ${
                hasAnswered ? "cursor-default" : "cursor-pointer"
              } ${stateStyles}`}
            >
              <span className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--nr-border)] bg-[var(--nr-card)] text-xs font-bold">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{option}</span>
              </span>
              {hasAnswered && correctOption && (
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              )}
              {hasAnswered && chosen && !correctOption && (
                <XCircle
                  className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {hasAnswered && (
        <div
          role="status"
          className={`rounded-xl border p-4 text-sm leading-relaxed ${
            isCorrect
              ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--nr-ink)]"
              : "border-amber-500/40 bg-amber-500/10 text-[var(--nr-ink)]"
          }`}
        >
          <p className="font-semibold mb-1">
            {isCorrect ? "Spot on — locked in!" : "Good try — here is the key link:"}
          </p>
          <p className="text-[var(--nr-muted)]">{quiz.explanation}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {hasAnswered && !isCorrect ? (
          <button
            type="button"
            onClick={() => setSelectedIdx(null)}
            className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl border border-[var(--nr-border)] px-3.5 py-2 text-xs font-semibold text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Try Again
          </button>
        ) : (
          <span className="text-xs text-[var(--nr-muted)]">
            {hasAnswered
              ? "Checkpoint complete"
              : "Pick an option to check your focus"}
          </span>
        )}

        <button
          type="button"
          onClick={onContinue}
          className="inline-flex min-h-[2.5rem] items-center gap-2 rounded-xl bg-[var(--nr-accent)] px-4 py-2 text-sm font-semibold text-[var(--nr-accent-ink)] shadow-sm hover:opacity-95 cursor-pointer"
        >
          {hasAnswered ? continueLabel : "Skip Checkpoint"}
        </button>
      </div>
    </section>
  );
}
