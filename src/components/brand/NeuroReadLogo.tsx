import React from "react";

interface NeuroReadLogoProps {
  className?: string;
  size?: number;
}

/**
 * Custom geometric brand mark combining an open book silhouette,
 * a focus aperture, and connected neural nodes.
 * Adapts automatically to light and dark themes via currentColor and --nr-accent.
 */
export function NeuroReadLogo({
  className = "",
  size = 36,
}: NeuroReadLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Subtle geometric container */}
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="10"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />

      {/* Open book spine & pages */}
      <path
        d="M9 13.5C12.8 11.8 16.8 12.2 20 14.5C23.2 12.2 27.2 11.8 31 13.5V27.5C27.2 25.8 23.2 26.2 20 28.5C16.8 26.2 12.8 25.8 9 27.5V13.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 14.5V28.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Neural connection arc & focus node */}
      <path
        d="M13.5 18.5C15.5 16.5 17.8 16.2 20 17.2C22.2 16.2 24.5 16.5 26.5 18.5"
        stroke="var(--nr-accent)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="13.5" cy="18.8" r="2" fill="var(--nr-accent)" />
      <circle cx="20" cy="10.2" r="2.1" fill="var(--nr-accent)" />
      <circle cx="26.5" cy="18.8" r="2" fill="var(--nr-accent)" />
      <path
        d="M14.8 17.2L18.7 11.8M25.2 17.2L21.3 11.8"
        stroke="var(--nr-accent)"
        strokeWidth="1.3"
        strokeOpacity="0.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
