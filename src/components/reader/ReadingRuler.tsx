"use client";

import React, { useEffect, useState } from "react";

interface ReadingRulerProps {
  enabled: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  bandHeightPx?: number;
}

/**
 * Translucent horizontal focus band that follows pointer Y and ArrowUp/ArrowDown keys,
 * gently dimming surrounding lines to prevent visual crowding and line-skipping.
 */
export function ReadingRuler({
  enabled,
  containerRef,
  bandHeightPx = 68,
}: ReadingRulerProps) {
  const [bandTop, setBandTop] = useState<number>(120);

  useEffect(() => {
    if (!enabled) return;

    const handlePointerMove = (e: PointerEvent) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom &&
        e.clientX >= rect.left &&
        e.clientX <= rect.right
      ) {
        const relativeY = e.clientY - rect.top - bandHeightPx / 2;
        const clamped = Math.max(
          0,
          Math.min(relativeY, Math.max(0, rect.height - bandHeightPx))
        );
        setBandTop(clamped);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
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

      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const container = containerRef.current;
        if (!container) return;
        const maxTop = Math.max(0, container.clientHeight - bandHeightPx);
        const step = 32;
        setBandTop((prev) =>
          e.key === "ArrowDown"
            ? Math.min(maxTop, prev + step)
            : Math.max(0, prev - step)
        );
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled, containerRef, bandHeightPx]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl"
    >
      {/* Top dimmed mask */}
      <div
        className="absolute inset-x-0 top-0 bg-[var(--nr-ruler-scrim)] backdrop-blur-[0.5px]"
        style={{ height: `${bandTop}px` }}
      />
      {/* Active reading band */}
      <div
        className="absolute inset-x-0 border-y-2 border-[var(--nr-accent)]/45 bg-[var(--nr-ruler-highlight)]"
        style={{
          top: `${bandTop}px`,
          height: `${bandHeightPx}px`,
        }}
      />
      {/* Bottom dimmed mask */}
      <div
        className="absolute inset-x-0 bottom-0 bg-[var(--nr-ruler-scrim)] backdrop-blur-[0.5px]"
        style={{ top: `${bandTop + bandHeightPx}px` }}
      />
    </div>
  );
}
