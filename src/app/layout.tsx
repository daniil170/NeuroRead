import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Lexend, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const lexend = Lexend({
  variable: "--font-dyslexic",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "NeuroRead | Adaptive Reading Studio for Neurodivergent Minds",
  description:
    "Accessible EdTech reading platform with dyslexia-friendly typography, Bionic Reading, Reading Ruler, ADHD micro-card learning, synced TTS, and AI concept maps.",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-reader-theme="dark"
      className={`${plusJakarta.variable} ${lexend.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col selection:bg-[var(--nr-accent-soft)] selection:text-[var(--nr-ink)]">
        {children}
      </body>
    </html>
  );
}
