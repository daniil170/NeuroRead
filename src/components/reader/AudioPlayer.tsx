"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play, SkipBack, SkipForward, Square, Volume2 } from "lucide-react";
import type { SpeechRate } from "@/types/reader";

interface AudioPlayerProps {
  sentences: string[];
  rate: SpeechRate;
  onRateChange: (rate: SpeechRate) => void;
  onActiveChange: (
    sentenceIndex: number | null,
    wordCharOffset: number | null
  ) => void;
  contextLabel?: string;
}

const RATES: SpeechRate[] = [0.75, 1, 1.25, 1.5];

const emptySubscribe = () => () => {};

/**
 * Synced browser Text-to-Speech player using window.speechSynthesis.
 * Speaks sentence-by-sentence and emits active sentence + word boundary offsets.
 */
export function AudioPlayer({
  sentences,
  rate,
  onRateChange,
  onActiveChange,
  contextLabel = "passage",
}: AudioPlayerProps) {
  const supported = useSyncExternalStore(
    emptySubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => true
  );
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const [currentIndex, setCurrentIndex] = useState(0);

  const sessionTokenRef = useRef(0);
  const rateRef = useRef(rate);

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  const stopSpeech = useCallback(() => {
    sessionTokenRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
    setCurrentIndex(0);
    onActiveChange(null, null);
  }, [onActiveChange]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakFromIndex = useCallback(
    (startIndex: number, initialRate: SpeechRate) => {
      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        sentences.length === 0
      ) {
        return;
      }

      const token = ++sessionTokenRef.current;

      const runUtterance = (index: number, speechRate: SpeechRate) => {
        if (sessionTokenRef.current !== token) return;
        if (index >= sentences.length) {
          stopSpeech();
          return;
        }

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(sentences[index]);
        utterance.rate = speechRate;
        utterance.lang = "en-US";

        setStatus("playing");
        setCurrentIndex(index);
        onActiveChange(index, null);

        utterance.onboundary = (event) => {
          if (sessionTokenRef.current !== token) return;
          if (event.name === "word" || typeof event.charIndex === "number") {
            onActiveChange(index, event.charIndex);
          }
        };

        utterance.onend = () => {
          if (sessionTokenRef.current !== token) return;
          const nextIndex = index + 1;
          if (nextIndex < sentences.length) {
            runUtterance(nextIndex, rateRef.current);
          } else {
            stopSpeech();
          }
        };

        utterance.onerror = () => {
          if (sessionTokenRef.current !== token) return;
          stopSpeech();
        };

        window.speechSynthesis.speak(utterance);
      };

      runUtterance(startIndex, initialRate);
    },
    [sentences, onActiveChange, stopSpeech]
  );

  const handlePlayPause = () => {
    if (!supported || sentences.length === 0) return;

    if (status === "playing") {
      window.speechSynthesis.pause();
      setStatus("paused");
      return;
    }

    if (status === "paused") {
      window.speechSynthesis.resume();
      setStatus("playing");
      return;
    }

    speakFromIndex(currentIndex, rate);
  };

  const handleRateSelect = (nextRate: SpeechRate) => {
    onRateChange(nextRate);
    if (status === "playing") {
      speakFromIndex(currentIndex, nextRate);
    }
  };

  const handleStep = (delta: number) => {
    const nextIdx = Math.max(
      0,
      Math.min(sentences.length - 1, currentIndex + delta)
    );
    setCurrentIndex(nextIdx);
    if (status === "playing" || status === "paused") {
      speakFromIndex(nextIdx, rate);
    }
  };

  if (!supported) {
    return (
      <div className="rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-4 py-2.5 text-xs text-[var(--nr-muted)]">
        Text-to-Speech is not supported in this browser.
      </div>
    );
  }

  return (
    <section
      aria-label="Synced audio reader"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-4 py-2.5 shadow-xs"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--nr-ink)]">
          <Volume2 className="h-4 w-4 text-[var(--nr-accent)]" aria-hidden="true" />
          Listen ({contextLabel})
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            disabled={sentences.length <= 1}
            aria-label="Previous sentence"
            className="inline-flex min-h-[2.25rem] min-w-[2.25rem] items-center justify-center rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-ink)] disabled:opacity-40 cursor-pointer hover:border-[var(--nr-accent)]"
          >
            <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handlePlayPause}
            className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl bg-[var(--nr-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nr-accent-ink)] shadow-xs cursor-pointer hover:opacity-95"
          >
            {status === "playing" ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {status === "paused" ? "Resume" : "Read Aloud"}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleStep(1)}
            disabled={sentences.length <= 1}
            aria-label="Next sentence"
            className="inline-flex min-h-[2.25rem] min-w-[2.25rem] items-center justify-center rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-ink)] disabled:opacity-40 cursor-pointer hover:border-[var(--nr-accent)]"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {status !== "idle" && (
            <button
              type="button"
              onClick={stopSpeech}
              aria-label="Stop reading aloud"
              className="inline-flex min-h-[2.25rem] min-w-[2.25rem] items-center justify-center rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {status !== "idle" && (
          <span className="text-xs font-medium text-[var(--nr-accent)]">
            Sentence {currentIndex + 1}/{sentences.length}
          </span>
        )}
      </div>

      <div
        role="group"
        aria-label="Playback speed"
        className="flex items-center gap-1"
      >
        <span className="mr-1 text-xs font-medium text-[var(--nr-muted)]">
          Speed:
        </span>
        {RATES.map((r) => {
          const active = rate === r;
          return (
            <button
              key={r}
              type="button"
              aria-pressed={active}
              onClick={() => handleRateSelect(r)}
              className={`min-h-[2rem] rounded-lg border px-2 py-1 text-xs font-mono font-semibold cursor-pointer transition-colors ${
                active
                  ? "border-[var(--nr-accent)] bg-[var(--nr-accent-soft)] text-[var(--nr-accent)]"
                  : "border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
              }`}
            >
              {r}x
            </button>
          );
        })}
      </div>
    </section>
  );
}
