# NeuroRead — Adaptive Reading Studio for Neurodivergent Minds

> Built for **Ryze Hacks 2026** (*Accessible Education* track · *Best Design* nomination)

**NeuroRead** is a calm, zero-friction adaptive learning platform designed for students with **dyslexia**, **ADHD**, and **language barriers**. Built with an editorial Linear/Obsidian-inspired interface, NeuroRead adapts typography, focus pacing, voice narration, active recall, and visual concept mapping in real time.

---

## The Problem

Academic textbooks, research papers, and technical documentation are overwhelmingly built for neurotypical reading patterns:
- **Visual crowding & glare** cause line-skipping and fatigue for readers with dyslexia.
- **Unbroken walls of text** trigger cognitive overload and loss of focus for learners with ADHD.
- **Dense domain jargon** creates steep comprehension barriers for non-native English students.

---

## Key Features

### 1. Custom Brand Identity & 1-Click Instant Demo Hero
- **Custom Geometric SVG Logo:** Combines an open book silhouette, focus aperture, and connected neural nodes that adapt across dark and light themes.
- **Zero-Friction Onboarding:** Launch straight into an interactive demo in 1 click (**Launch Instant Demo**), pick from **3 curated study domains** (*Neuroscience*, *History*, *Technical Docs*), or import custom notes / PDF files with zero sign-up.

### 2. Editorial Dark Mode & Stress-Reducing Themes
- **Obsidian/Linear Editorial Dark Theme:** Deep graphite canvas (`#0E0F11`), elevated slate cards (`#1A1C20`), subtle hairline borders, soft off-white ink (`#EDEDEF`), and tactile warm amber (`#E5A93C`) & sage (`#5E9E7E`) accents — zero harsh AI neons or gradients.
- **4 Reading Surfaces:** Switch instantaneously between **Editorial Dark**, **Clean White**, **Warm Cream (`#FAF6EE`)**, and **Calm Mint (`#EBF5EE`)**.
- **Typography & Focus Aids:** Switch between **Sans** (`Plus Jakarta Sans`), **Dyslexia-Friendly** (`Lexend`), and **Monospace** (`JetBrains Mono`), adjust font size / line height / letter spacing, toggle **Bionic Reading** (45% fixation bolding), and enable the **Reading Ruler** (tracks mouse & `↑`/`↓` keys).

### 3. ElevenLabs HD Voice TTS (with Seamless Browser Fallback)
- **Server-Side `/api/tts` Route:** Uses **ElevenLabs (`eleven_turbo_v2_5`)** when `ELEVENLABS_API_KEY` is configured in `.env.local`, streaming `audio/mpeg` with client-side sentence caching, playback timeline scrubbing, and speed control (`0.75x`, `1x`, `1.25x`, `1.5x`).
- **Animated Soundwave Visualizer & Seamless Fallback:** Displays live equalizer bars and automatically switches to `window.speechSynthesis` if no key is configured or a request fails, clearly indicating `HD Voice` or `Browser TTS`.

### 4. Obsidian-Style Force-Directed Concept Map
- **Real-Time Physics Simulation:** Built on a Retina-scaled HTML5 `<canvas>` with `requestAnimationFrame` spring physics, Coulomb repulsion, center gravity, and subtle organic breathing motion (respecting `prefers-reduced-motion`).
- **Interactive Exploration:** Drag nodes to pull connected ideas, hover to isolate direct neighbors, scroll to zoom, drag empty space to pan, or center the view in 1 click.
- **Node Inspector Card:** Clicking or keyboard-selecting any node opens its **ELI12 explanation**, an exact **quote from the reading**, direct conceptual links, and a **Speak** button.

### 5. Framer Motion Micro-Cards, Focus XP & AI Active Recall Quests
- **Tactile Card Physics:** `framer-motion` spring transitions, swipe left/right gestures, and stacked background depth cards in **ADHD Cards** mode.
- **Focus XP, Streak & Flow Meter:** Earn XP for reading cards, passing inline focus checkpoints every 3 cards, and completing challenges across Flow Meter milestones (*Warm-Up → Locked In → Deep Flow → Mastery Flow*).
- **AI Active Recall Quests:** Generates 3 varied active-recall challenges (*Conclusion Synthesis*, *Causal Sequence Builder*, and *True or Myth Blitz*) via `/api/ai` or deterministic local fallback.

### 6. Ambient Focus Tools, 10-Second TL;DR & Markdown Export
- **Focus Pomodoro + Web Audio Soundscapes:** 15-minute / 25-minute timer paired with a zero-dependency Web Audio API generator (**Brown Noise**, **Soft Rain**, **Ambient Drone**) and volume slider.
- **3 Key Takeaways in 10 Seconds:** Expandable TL;DR bar above readings to eliminate wall-of-text anxiety before diving in.
- **Export Study Kit (`.md`):** 1-click download compiling the 3 key takeaways, chunked notes, simplified glossary & translations, quizzes with explanations, and concept map links into clean Markdown.

---

## Tech Stack & Architecture

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling & Motion:** Tailwind CSS v4 + CSS Custom Properties + Framer Motion
- **Audio & Graphics:** ElevenLabs TTS API, Web Speech API, Web Audio API, HTML5 Canvas Physics
- **PDF Parsing:** `pdfjs-dist` (100% client-side extraction)
- **Icons:** Lucide React

```text
src/
├── app/
│   ├── api/
│   │   ├── ai/route.ts         # ELI12, Translate, Concept Map, Recall Quests, TL;DR + local fallback
│   │   └── tts/route.ts        # ElevenLabs HD Voice endpoint (audio/mpeg) + availability check
│   ├── globals.css             # Editorial dark/light tokens, focus outlines, accessibility CSS
│   ├── layout.tsx              # Next/font loading (Plus Jakarta Sans, Lexend, JetBrains Mono)
│   └── page.tsx                # Hero onboarding + adaptive study studio
├── components/
│   ├── brand/                  # NeuroReadLogo custom SVG brand mark
│   ├── modes/                  # StandardView, AdhdCardDeck, QuizCard, RecallQuestPanel, ConceptMap
│   ├── onboarding/             # HeroLanding 1-click instant demo experience
│   ├── reader/                 # BionicText, DyslexiaWrapper, ReadingRuler, AudioPlayer, TermPopover, TldrBar
│   ├── toolbar/                # AccessibilityToolbar, DocumentPicker, FocusTimerBar, PasteTextDialog
│   └── ui/                     # Accessible ToggleButton and LabeledSlider primitives
├── data/
│   └── demoSamples.ts          # 3 rich interactive study samples with quizzes, glossaries & graphs
├── lib/
│   ├── aiClient.ts             # Resilient client for /api/ai
│   ├── ambientAudio.ts         # Procedural Web Audio API soundscape generator
│   ├── bionic.ts               # Pure Bionic Reading word-fixation engine
│   ├── exportStudyKit.ts       # Markdown Study Kit builder & downloader
│   ├── pdfParser.ts            # Client-side PDF text extraction via pdfjs-dist
│   └── textChunker.ts          # Micro-card chunker, fallback quizzes, TL;DR, quests & concept graphs
└── types/
    └── reader.ts               # Strict TypeScript interfaces
```

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **(Optional) Configure AI & HD Voice keys:**
   Copy `.env.example` to `.env.local` and add any of the optional keys:
   ```bash
   cp .env.example .env.local
   ```
   - `GEMINI_API_KEY` or `OPENAI_API_KEY` — enables live LLM explanations, translations, concept maps, TL;DRs, and recall quests.
   - `ELEVENLABS_API_KEY` (and optional `ELEVENLABS_VOICE_ID`) — enables ElevenLabs HD Voice in `AudioPlayer`.
   > **Note:** NeuroRead runs 100% out of the box with **zero API keys** via smart local fallbacks and browser TTS.

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Verify TypeScript, ESLint, and production build:**
   ```bash
   npx tsc --noEmit && npm run lint && npm run build
   ```
