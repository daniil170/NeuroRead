"use client";

import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Award,
  CheckCircle2,
  ListOrdered,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { requestAiAssist } from "@/lib/aiClient";
import type { ReaderDocument, RecallQuest } from "@/types/reader";

interface RecallQuestPanelProps {
  document: ReaderDocument;
  onXpEarned: (amount: number) => void;
  onClose: () => void;
}

/**
 * Interactive AI Active Recall Quests (Conclusion, Sequence Builder, True/Myth Blitz)
 * designed to lock in retention after a micro-card reading block.
 */
export function RecallQuestPanel({
  document,
  onXpEarned,
  onClose,
}: RecallQuestPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const [quests, setQuests] = useState<RecallQuest[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [providerLabel, setProviderLabel] = useState<string>("Smart Engine");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);

  // Per-quest interaction state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
  const [trueMythPick, setTrueMythPick] = useState<boolean | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const startQuests = async () => {
    setLoading(true);
    const res = await requestAiAssist(
      {
        action: "recall-quests",
        title: document.title,
        fullText: document.content,
      },
      document
    );
    setQuests(res.quests ?? []);
    setProviderLabel(res.mode === "ai" ? "AI Generated" : "Smart Recall");
    setCurrentIdx(0);
    setSolvedCount(0);
    resetQuestStep();
    setLoading(false);
  };

  function resetQuestStep() {
    setSelectedOption(null);
    setSelectedOrder([]);
    setTrueMythPick(null);
    setSubmitted(false);
    setIsCorrect(false);
  }

  const activeQuest = quests?.[currentIdx] ?? null;

  // Deterministic scramble for sequence steps so the order isn't trivially pre-sorted
  const shuffledSequenceSteps = useMemo(() => {
    if (!activeQuest || activeQuest.type !== "sequence") return [];
    const items = [...activeQuest.correctOrder];
    if (items.length >= 3) {
      return [items[1], items[2], items[0]];
    }
    return items.reverse();
  }, [activeQuest]);

  if (!quests) {
    return (
      <div className="rounded-2xl border border-[var(--nr-accent)]/40 bg-[var(--nr-card)] p-6 text-center space-y-4">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--nr-accent-soft)] text-[var(--nr-accent)]">
          <Trophy className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-[var(--nr-ink)]">
            Active Recall Quest
          </h3>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-[var(--nr-muted)]">
            Reinforce what you just read with 3 rapid-fire challenges:
            conclusion synthesis, causal sequencing, and True or Myth blitz.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void startQuests()}
            className="inline-flex min-h-[2.6rem] items-center gap-2 rounded-xl bg-[var(--nr-accent)] px-5 py-2 text-sm font-semibold text-[var(--nr-accent-ink)] hover:opacity-90 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Generating Quests...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Start Quest (+150 XP)
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[2.6rem] rounded-xl border border-[var(--nr-border)] px-4 py-2 text-xs font-semibold text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
          >
            Back to Cards
          </button>
        </div>
      </div>
    );
  }

  if (currentIdx >= quests.length) {
    return (
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-2xl border border-[var(--nr-sage)]/50 bg-[var(--nr-card)] p-7 text-center space-y-4"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--nr-sage-soft)] text-[var(--nr-sage)]">
          <Award className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="text-xl font-bold text-[var(--nr-ink)]">
          Quest Complete! {solvedCount}/{quests.length} Mastered
        </h3>
        <p className="text-sm text-[var(--nr-muted)]">
          Active recall strengthens synaptic pathways far more effectively than
          passive re-reading.
        </p>
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[2.5rem] rounded-xl bg-[var(--nr-accent)] px-5 py-2 text-sm font-semibold text-[var(--nr-accent-ink)] cursor-pointer hover:opacity-90"
          >
            Return to Deck
          </button>
        </div>
      </motion.div>
    );
  }

  if (!activeQuest) return null;

  const handleSubmitConclusion = (idx: number) => {
    if (submitted || activeQuest.type !== "conclusion") return;
    setSelectedOption(idx);
    const correct = idx === activeQuest.correctIndex;
    setSubmitted(true);
    setIsCorrect(correct);
    if (correct) {
      setSolvedCount((c) => c + 1);
      onXpEarned(50);
    }
  };

  const handleToggleSequenceStep = (step: string) => {
    if (submitted || activeQuest.type !== "sequence") return;
    setSelectedOrder((prev) => {
      if (prev.includes(step)) {
        return prev.filter((item) => item !== step);
      }
      const next = [...prev, step];
      if (next.length === activeQuest.correctOrder.length) {
        const correct = next.every(
          (val, i) => val === activeQuest.correctOrder[i]
        );
        setSubmitted(true);
        setIsCorrect(correct);
        if (correct) {
          setSolvedCount((c) => c + 1);
          onXpEarned(50);
        }
      }
      return next;
    });
  };

  const handlePickTrueMyth = (pick: boolean) => {
    if (submitted || activeQuest.type !== "true-myth") return;
    setTrueMythPick(pick);
    const correct = pick === activeQuest.isTrue;
    setSubmitted(true);
    setIsCorrect(correct);
    if (correct) {
      setSolvedCount((c) => c + 1);
      onXpEarned(50);
    }
  };

  const nextQuest = () => {
    setCurrentIdx((i) => i + 1);
    resetQuestStep();
  };

  return (
    <motion.section
      key={activeQuest.id}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      aria-label={`Active Recall Quest ${currentIdx + 1} of ${quests.length}`}
      className="rounded-2xl border border-[var(--nr-accent)]/45 bg-[var(--nr-card)] p-6 sm:p-8 shadow-md space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nr-accent-soft)] px-3 py-1 text-xs font-bold text-[var(--nr-accent)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Quest {currentIdx + 1} of {quests.length}
          </span>
          <span className="rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--nr-muted)]">
            {providerLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
        >
          Exit Quest
        </button>
      </div>

      <h3 className="text-lg font-bold text-[var(--nr-ink)]">
        {activeQuest.prompt}
      </h3>

      {/* Type 1: Conclusion */}
      {activeQuest.type === "conclusion" && (
        <div className="space-y-2.5">
          {activeQuest.options.map((opt, idx) => {
            const chosen = selectedOption === idx;
            const correctOpt = idx === activeQuest.correctIndex;
            let style =
              "border-[var(--nr-border)] bg-[var(--nr-surface)] hover:border-[var(--nr-accent)]";
            if (submitted) {
              if (correctOpt) {
                style = "border-[var(--nr-sage)] bg-[var(--nr-sage-soft)] font-semibold";
              } else if (chosen) {
                style = "border-rose-500 bg-rose-500/10";
              } else {
                style = "border-[var(--nr-border)] opacity-55";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={submitted}
                onClick={() => handleSubmitConclusion(idx)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left text-sm cursor-pointer disabled:cursor-default ${style}`}
              >
                <span>{opt}</span>
                {submitted && correctOpt && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--nr-sage)]" aria-hidden="true" />
                )}
                {submitted && chosen && !correctOpt && (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Type 2: Sequence Builder */}
      {activeQuest.type === "sequence" && (
        <div className="space-y-3">
          <p className="inline-flex items-center gap-1.5 text-xs text-[var(--nr-muted)]">
            <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
            Click the 3 steps in chronological/causal order (1 → 2 → 3):
          </p>
          <div className="space-y-2">
            {shuffledSequenceSteps.map((step, idx) => {
              const orderNum = selectedOrder.indexOf(step);
              const picked = orderNum !== -1;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={submitted}
                  onClick={() => handleToggleSequenceStep(step)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm cursor-pointer transition-colors disabled:cursor-default ${
                    picked
                      ? "border-[var(--nr-accent)] bg-[var(--nr-accent-soft)]"
                      : "border-[var(--nr-border)] bg-[var(--nr-surface)] hover:border-[var(--nr-accent)]"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      picked
                        ? "bg-[var(--nr-accent)] text-[var(--nr-accent-ink)]"
                        : "border border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)]"
                    }`}
                  >
                    {picked ? orderNum + 1 : "•"}
                  </span>
                  <span>{step}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Type 3: True or Myth Blitz */}
      {activeQuest.type === "true-myth" && (
        <div className="space-y-4">
          <blockquote className="rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-4 text-sm font-medium leading-relaxed text-[var(--nr-ink)]">
            “{activeQuest.statement}”
          </blockquote>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "True", value: true },
              { label: "Myth", value: false },
            ].map(({ label, value }) => {
              const chosen = trueMythPick === value;
              const correctChoice = activeQuest.isTrue === value;
              let btnStyle =
                "border-[var(--nr-border)] bg-[var(--nr-surface)] hover:border-[var(--nr-accent)]";
              if (submitted) {
                if (correctChoice) {
                  btnStyle =
                    "border-[var(--nr-sage)] bg-[var(--nr-sage-soft)] font-bold";
                } else if (chosen) {
                  btnStyle = "border-rose-500 bg-rose-500/10";
                }
              }

              return (
                <button
                  key={label}
                  type="button"
                  disabled={submitted}
                  onClick={() => handlePickTrueMyth(value)}
                  className={`min-h-[3rem] rounded-xl border px-4 py-2.5 text-sm font-semibold cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Feedback & Next */}
      {submitted && (
        <div
          role="status"
          className={`rounded-xl border p-4 text-sm ${
            isCorrect
              ? "border-[var(--nr-sage)]/50 bg-[var(--nr-sage-soft)]"
              : "border-[var(--nr-accent)]/50 bg-[var(--nr-accent-soft)]"
          }`}
        >
          <p className="font-bold text-[var(--nr-ink)]">
            {isCorrect ? "+50 XP · Nailed it!" : "Review insight:"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--nr-muted)]">
            {activeQuest.explanation}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-1">
        {submitted && !isCorrect && activeQuest.type === "sequence" ? (
          <button
            type="button"
            onClick={resetQuestStep}
            className="inline-flex min-h-[2.4rem] items-center gap-1.5 rounded-xl border border-[var(--nr-border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry Order
          </button>
        ) : (
          <span className="text-xs text-[var(--nr-muted)]">
            {submitted ? "Ready for next challenge" : "Earn +50 XP per challenge"}
          </span>
        )}

        <button
          type="button"
          onClick={nextQuest}
          className="min-h-[2.5rem] rounded-xl bg-[var(--nr-accent)] px-5 py-2 text-sm font-semibold text-[var(--nr-accent-ink)] hover:opacity-90 cursor-pointer"
        >
          {currentIdx + 1 === quests.length ? "Finish Quest" : "Next Challenge"}
        </button>
      </div>
    </motion.section>
  );
}
