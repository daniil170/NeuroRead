"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CloudRain,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  Waves,
} from "lucide-react";
import {
  AmbientSoundscapeEngine,
  type AmbientSoundType,
} from "@/lib/ambientAudio";

const PRESET_MINUTES = [15, 25] as const;

const SOUND_OPTIONS: {
  id: AmbientSoundType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "off", label: "Silent", icon: Volume2 },
  { id: "brown", label: "Brown Noise", icon: Waves },
  { id: "rain", label: "Soft Rain", icon: CloudRain },
  { id: "drone", label: "Ambient", icon: Headphones },
];

/**
 * Unobtrusive Focus Pomodoro timer (15 / 25 min) paired with a Web Audio API
 * procedural ambient soundscape generator for ADHD deep work.
 */
export function FocusTimerBar() {
  const [presetMinutes, setPresetMinutes] = useState<15 | 25>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [soundType, setSoundType] = useState<AmbientSoundType>("off");
  const [volume, setVolume] = useState(0.55);

  const engineRef = useRef<AmbientSoundscapeEngine | null>(null);

  useEffect(() => {
    engineRef.current = new AmbientSoundscapeEngine();
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          engineRef.current?.playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  const handleSelectPreset = (mins: 15 | 25) => {
    setRunning(false);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleSoundSelect = (nextType: AmbientSoundType) => {
    setSoundType(nextType);
    engineRef.current?.start(nextType, volume);
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    engineRef.current?.setVolume(nextVol);
  };

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secsDisplay = String(secondsLeft % 60).padStart(2, "0");

  return (
    <section
      aria-label="Focus timer and ambient soundscapes"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] px-4 py-2.5 text-xs"
    >
      {/* Pomodoro Timer */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--nr-ink)]">
          <Timer className="h-3.5 w-3.5 text-[var(--nr-accent)]" aria-hidden="true" />
          Focus Timer
        </span>

        <div
          role="group"
          aria-label="Timer duration presets"
          className="flex items-center gap-1"
        >
          {PRESET_MINUTES.map((mins) => (
            <button
              key={mins}
              type="button"
              aria-pressed={presetMinutes === mins}
              onClick={() => handleSelectPreset(mins)}
              className={`min-h-[1.85rem] rounded-lg border px-2 py-0.5 font-mono font-semibold cursor-pointer ${
                presetMinutes === mins
                  ? "border-[var(--nr-accent)] bg-[var(--nr-accent-soft)] text-[var(--nr-accent)]"
                  : "border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>

        <span
          aria-live="off"
          className="rounded-lg border border-[var(--nr-border)] bg-[var(--nr-card)] px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-[var(--nr-ink)]"
        >
          {minsDisplay}:{secsDisplay}
        </span>

        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          aria-label={running ? "Pause focus timer" : "Start focus timer"}
          className="inline-flex min-h-[1.9rem] items-center gap-1 rounded-lg bg-[var(--nr-accent)] px-2.5 py-1 font-semibold text-[var(--nr-accent-ink)] cursor-pointer hover:opacity-90"
        >
          {running ? (
            <>
              <Pause className="h-3 w-3" aria-hidden="true" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-3 w-3" aria-hidden="true" />
              Start
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSelectPreset(presetMinutes)}
          aria-label="Reset focus timer"
          className="inline-flex min-h-[1.9rem] min-w-[1.9rem] items-center justify-center rounded-lg border border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Web Audio Ambient Soundscapes */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-[var(--nr-muted)]">Soundscape:</span>
        <div
          role="group"
          aria-label="Ambient soundscape selector"
          className="flex flex-wrap items-center gap-1"
        >
          {SOUND_OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = soundType === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSoundSelect(id)}
                className={`inline-flex min-h-[1.9rem] items-center gap-1 rounded-lg border px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  active
                    ? "border-[var(--nr-sage)] bg-[var(--nr-sage-soft)] text-[var(--nr-sage)] font-semibold"
                    : "border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-muted)] hover:text-[var(--nr-ink)]"
                }`}
              >
                <Icon className="h-3 w-3" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {soundType !== "off" && (
          <label className="flex items-center gap-1.5 text-[11px] text-[var(--nr-muted)]">
            <span className="visually-hidden">Ambient volume</span>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              aria-label="Ambient soundscape volume"
              className="nr-slider h-1.5 w-16 rounded-full"
            />
          </label>
        )}
      </div>
    </section>
  );
}
