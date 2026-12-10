"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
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
const WAVEFORM_HEIGHTS = [35, 68, 52, 90, 44, 78, 95, 60, 82, 48, 72, 40];

const emptySubscribe = () => () => {};

/**
 * Adaptive AudioPlayer: uses ElevenLabs HD Voice via /api/tts when configured,
 * and seamlessly falls back to browser window.speechSynthesis with live waveform & timeline.
 */
export function AudioPlayer({
  sentences,
  rate,
  onRateChange,
  onActiveChange,
  contextLabel = "passage",
}: AudioPlayerProps) {
  const browserTtsSupported = useSyncExternalStore(
    emptySubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => true
  );

  const [elevenLabsReady, setElevenLabsReady] = useState(false);
  const [runtimeFallback, setRuntimeFallback] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "loading" | "playing" | "paused"
  >("idle");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);

  const sessionTokenRef = useRef(0);
  const rateRef = useRef(rate);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const blobCacheRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    rateRef.current = rate;
    if (audioElRef.current) {
      audioElRef.current.playbackRate = rate;
    }
  }, [rate]);

  // Check if ElevenLabs is configured on the server
  useEffect(() => {
    let active = true;
    fetch("/api/tts")
      .then((res) => (res.ok ? res.json() : { available: false }))
      .then((data: { available?: boolean }) => {
        if (active && data.available) {
          setElevenLabsReady(true);
        }
      })
      .catch(() => {
        // Keep browser TTS fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const usingHdVoice = elevenLabsReady && !runtimeFallback;

  const stopAll = useCallback(() => {
    sessionTokenRef.current += 1;
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = "";
      audioElRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
    setCurrentIndex(0);
    setAudioProgress(0);
    setAudioDuration(0);
    onActiveChange(null, null);
  }, [onActiveChange]);

  useEffect(() => {
    const cache = blobCacheRef.current;
    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      for (const url of cache.values()) {
        URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, []);

  const speakBrowserFromIndex = useCallback(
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
          stopAll();
          return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(sentences[index]);
        utterance.rate = speechRate;
        utterance.lang = "en-US";

        setStatus("playing");
        setCurrentIndex(index);
        setAudioProgress(0);
        setAudioDuration(0);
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
            stopAll();
          }
        };

        utterance.onerror = () => {
          if (sessionTokenRef.current !== token) return;
          stopAll();
        };

        window.speechSynthesis.speak(utterance);
      };

      runUtterance(startIndex, initialRate);
    },
    [sentences, onActiveChange, stopAll]
  );

  const playElevenLabsFromIndex = useCallback(
    async (startIndex: number, initialRate: SpeechRate) => {
      if (sentences.length === 0) return;

      const token = ++sessionTokenRef.current;

      const runAudio = async (index: number) => {
        if (sessionTokenRef.current !== token) return;
        if (index >= sentences.length) {
          stopAll();
          return;
        }

        const text = sentences[index];
        setStatus("loading");
        setCurrentIndex(index);
        setAudioProgress(0);
        setAudioDuration(0);
        onActiveChange(index, null);

        try {
          let objectUrl = blobCacheRef.current.get(text);
          if (!objectUrl) {
            const res = await fetch("/api/tts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text }),
            });

            if (!res.ok) {
              throw new Error("TTS fallback needed");
            }

            const blob = await res.blob();
            objectUrl = URL.createObjectURL(blob);
            blobCacheRef.current.set(text, objectUrl);
          }

          if (sessionTokenRef.current !== token) return;

          if (audioElRef.current) {
            audioElRef.current.pause();
          }

          const audio = new Audio(objectUrl);
          audio.playbackRate = rateRef.current || initialRate;
          audioElRef.current = audio;

          audio.onloadedmetadata = () => {
            if (sessionTokenRef.current !== token) return;
            setAudioDuration(audio.duration || 0);
          };

          audio.ontimeupdate = () => {
            if (sessionTokenRef.current !== token) return;
            setAudioProgress(audio.currentTime || 0);
            if (audio.duration > 0) {
              // Approximate active word offset smoothly during ElevenLabs playback
              const approxOffset = Math.floor(
                (audio.currentTime / audio.duration) * text.length
              );
              onActiveChange(index, approxOffset);
            }
          };

          audio.onended = () => {
            if (sessionTokenRef.current !== token) return;
            const nextIndex = index + 1;
            if (nextIndex < sentences.length) {
              void runAudio(nextIndex);
            } else {
              stopAll();
            }
          };

          audio.onerror = () => {
            if (sessionTokenRef.current !== token) return;
            setRuntimeFallback(true);
            speakBrowserFromIndex(index, rateRef.current);
          };

          await audio.play();
          if (sessionTokenRef.current === token) {
            setStatus("playing");
          }
        } catch {
          if (sessionTokenRef.current !== token) return;
          setRuntimeFallback(true);
          speakBrowserFromIndex(index, rateRef.current);
        }
      };

      await runAudio(startIndex);
    },
    [sentences, onActiveChange, stopAll, speakBrowserFromIndex]
  );

  const handlePlayPause = () => {
    if (sentences.length === 0) return;

    if (status === "playing") {
      if (usingHdVoice && audioElRef.current) {
        audioElRef.current.pause();
      } else if (browserTtsSupported) {
        window.speechSynthesis.pause();
      }
      setStatus("paused");
      return;
    }

    if (status === "paused") {
      if (usingHdVoice && audioElRef.current) {
        void audioElRef.current.play();
      } else if (browserTtsSupported) {
        window.speechSynthesis.resume();
      }
      setStatus("playing");
      return;
    }

    if (usingHdVoice) {
      void playElevenLabsFromIndex(currentIndex, rate);
    } else if (browserTtsSupported) {
      speakBrowserFromIndex(currentIndex, rate);
    }
  };

  const handleRateSelect = (nextRate: SpeechRate) => {
    onRateChange(nextRate);
    if (status === "playing") {
      if (usingHdVoice && audioElRef.current) {
        audioElRef.current.playbackRate = nextRate;
      } else if (browserTtsSupported) {
        speakBrowserFromIndex(currentIndex, nextRate);
      }
    }
  };

  const handleStep = (delta: number) => {
    const nextIdx = Math.max(
      0,
      Math.min(sentences.length - 1, currentIndex + delta)
    );
    setCurrentIndex(nextIdx);
    if (status === "playing" || status === "paused") {
      if (usingHdVoice) {
        void playElevenLabsFromIndex(nextIdx, rate);
      } else if (browserTtsSupported) {
        speakBrowserFromIndex(nextIdx, rate);
      }
    }
  };

  const handleScrub = (val: number) => {
    if (!audioElRef.current || !audioDuration) return;
    audioElRef.current.currentTime = val;
    setAudioProgress(val);
  };

  if (!browserTtsSupported && !usingHdVoice) {
    return (
      <div className="rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-4 py-2.5 text-xs text-[var(--nr-muted)]">
        Text-to-Speech is not supported in this browser.
      </div>
    );
  }

  const timelinePercent =
    usingHdVoice && audioDuration > 0
      ? Math.round((audioProgress / audioDuration) * 100)
      : sentences.length > 0
        ? Math.round(
            ((currentIndex + (status === "idle" ? 0 : 1)) / sentences.length) *
              100
          )
        : 0;

  return (
    <section
      aria-label="Synced audio reader"
      className="flex flex-col gap-2.5 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-4 py-3 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--nr-ink)]">
            <Volume2
              className="h-4 w-4 text-[var(--nr-accent)]"
              aria-hidden="true"
            />
            Listen ({contextLabel})
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
              usingHdVoice
                ? "border-[var(--nr-accent)]/40 bg-[var(--nr-accent-soft)] text-[var(--nr-accent)]"
                : "border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)]"
            }`}
          >
            {usingHdVoice ? (
              <>
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                HD Voice
              </>
            ) : (
              "Browser TTS"
            )}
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
              disabled={status === "loading"}
              className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl bg-[var(--nr-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nr-accent-ink)] shadow-xs cursor-pointer hover:opacity-95 disabled:opacity-70"
            >
              {status === "loading" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Loading
                </>
              ) : status === "playing" ? (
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
                onClick={stopAll}
                aria-label="Stop reading aloud"
                className="inline-flex min-h-[2.25rem] min-w-[2.25rem] items-center justify-center rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Animated soundwave bars */}
          <div
            aria-hidden="true"
            className="hidden sm:flex h-5 items-center gap-0.5 px-2"
          >
            {WAVEFORM_HEIGHTS.map((height, idx) => (
              <span
                key={idx}
                className={`w-1 rounded-full transition-all duration-300 ${
                  status === "playing"
                    ? "bg-[var(--nr-accent)] motion-safe:animate-pulse"
                    : "bg-[var(--nr-border-strong)]"
                }`}
                style={{
                  height:
                    status === "playing" ? `${height}%` : "28%",
                  animationDelay: `${idx * 90}ms`,
                }}
              />
            ))}
          </div>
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
      </div>

      {/* Live timeline bar when active */}
      {status !== "idle" && (
        <div className="flex items-center gap-3 text-[11px] text-[var(--nr-muted)]">
          <span className="font-medium text-[var(--nr-accent)] shrink-0">
            Sentence {currentIndex + 1}/{sentences.length}
          </span>
          {usingHdVoice && audioDuration > 0 ? (
            <input
              type="range"
              aria-label="Audio sentence timeline"
              min={0}
              max={audioDuration}
              step={0.1}
              value={audioProgress}
              onChange={(e) => handleScrub(parseFloat(e.target.value))}
              className="nr-slider h-1.5 w-full rounded-full"
            />
          ) : (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nr-border)]">
              <div
                className="h-full rounded-full bg-[var(--nr-accent)] transition-all duration-300"
                style={{ width: `${timelinePercent}%` }}
              />
            </div>
          )}
          <span className="font-mono shrink-0">{timelinePercent}%</span>
        </div>
      )}
    </section>
  );
}
