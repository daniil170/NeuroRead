"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface IntroSplashProps {
  visible: boolean;
  onComplete: () => void;
}

/**
 * Full-screen editorial intro splash animating the NeuroRead SVG logo
 * via pathLength drawing and warm amber neural node illumination (~2s).
 */
export function IntroSplash({ visible, onComplete }: IntroSplashProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!visible) return;

    if (prefersReducedMotion) {
      onComplete();
      return;
    }

    const timer = window.setTimeout(() => {
      onComplete();
    }, 2050);

    return () => window.clearTimeout(timer);
  }, [visible, prefersReducedMotion, onComplete]);

  return (
    <AnimatePresence>
      {visible && !prefersReducedMotion && (
        <motion.div
          key="neuroread-intro-splash"
          role="dialog"
          aria-modal="true"
          aria-label="NeuroRead loading intro"
          initial={{ opacity: 1, y: 0 }}
          exit={{
            opacity: 0,
            y: -28,
            transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0E0F11] text-[#EDEDEF] px-6"
        >
          {/* Skip button */}
          <button
            type="button"
            onClick={onComplete}
            className="absolute right-6 top-6 rounded-xl border border-white/10 bg-[#16181C] px-3.5 py-1.5 text-xs font-medium text-[#92969E] hover:border-[#E5A93C]/50 hover:text-[#EDEDEF] cursor-pointer transition-colors"
          >
            Skip
          </button>

          <div className="flex flex-col items-center gap-6">
            {/* Animated geometric NeuroRead logo */}
            <motion.svg
              width="88"
              height="88"
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <motion.rect
                x="1.5"
                y="1.5"
                width="37"
                height="37"
                rx="10"
                stroke="rgba(237,237,239,0.16)"
                strokeWidth="1.2"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Open book silhouette */}
              <motion.path
                d="M9 13.5C12.8 11.8 16.8 12.2 20 14.5C23.2 12.2 27.2 11.8 31 13.5V27.5C27.2 25.8 23.2 26.2 20 28.5C16.8 26.2 12.8 25.8 9 27.5V13.5Z"
                stroke="#EDEDEF"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.85, delay: 0.12, ease: "easeInOut" }}
              />

              <motion.path
                d="M20 14.5V28.5"
                stroke="#EDEDEF"
                strokeWidth="1.45"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.35, ease: "easeOut" }}
              />

              {/* Neural connection arc & links */}
              <motion.path
                d="M13.5 18.5C15.5 16.5 17.8 16.2 20 17.2C22.2 16.2 24.5 16.5 26.5 18.5"
                stroke="#E5A93C"
                strokeWidth="1.75"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.45, ease: "easeOut" }}
              />

              <motion.path
                d="M14.8 17.2L18.7 11.8M25.2 17.2L21.3 11.8"
                stroke="#E5A93C"
                strokeWidth="1.3"
                strokeOpacity="0.8"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.68, ease: "easeOut" }}
              />

              {/* Amber illuminated neural nodes */}
              {[
                { cx: 13.5, cy: 18.8, r: 2, delay: 0.78 },
                { cx: 26.5, cy: 18.8, r: 2, delay: 0.86 },
                { cx: 20, cy: 10.2, r: 2.2, delay: 0.94 },
              ].map((node, i) => (
                <motion.circle
                  key={i}
                  cx={node.cx}
                  cy={node.cy}
                  r={node.r}
                  fill="#E5A93C"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: [0, 1.35, 1], opacity: 1 }}
                  transition={{
                    duration: 0.4,
                    delay: node.delay,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              ))}
            </motion.svg>

            {/* Wordmark & tagline */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="text-center space-y-2"
            >
              <p className="text-2xl font-bold tracking-tight text-[#EDEDEF]">
                NeuroRead
              </p>
              <p className="text-sm font-medium tracking-wide text-[#92969E]">
                Read without friction.{" "}
                <span className="text-[#E5A93C]">Focus without fatigue.</span>
              </p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
