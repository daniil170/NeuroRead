"use client";

import React, { useId } from "react";

interface ToggleButtonProps {
  pressed: boolean;
  onToggle: () => void;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  className?: string;
}

/**
 * Accessible toggle button bound strictly to aria-pressed.
 */
export function ToggleButton({
  pressed,
  onToggle,
  label,
  description,
  icon,
  className = "",
}: ToggleButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={description ? `${label}: ${description}` : label}
      onClick={onToggle}
      className={`inline-flex min-h-[2.5rem] items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
        pressed
          ? "border-[var(--nr-accent)] bg-[var(--nr-accent)] text-[var(--nr-accent-ink)] shadow-sm"
          : "border-[var(--nr-border)] bg-[var(--nr-card)] text-[var(--nr-ink)] hover:border-[var(--nr-accent)]/50"
      } ${className}`}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      <span>{label}</span>
    </button>
  );
}

interface LabeledSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (value: number) => void;
}

/**
 * Native accessible range input with explicit label/for association and live readout.
 */
export function LabeledSlider({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}: LabeledSliderProps) {
  const id = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-xs font-medium">
        <label htmlFor={id} className="text-[var(--nr-ink)]">
          {label}
        </label>
        <span className="rounded-md border border-[var(--nr-border)] bg-[var(--nr-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--nr-muted)]">
          {displayValue}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="nr-slider h-2 w-full rounded-lg"
      />
    </div>
  );
}
