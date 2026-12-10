# NeuroRead — Adaptive Reading Studio for Neurodivergent Minds

> Built for **Ryze Hacks 2026** (*Accessible Education* track · *Best Design* nomination)

**NeuroRead** is a calm, zero-friction adaptive learning platform designed for students with **dyslexia**, **ADHD**, and **language barriers**. Instead of forcing every learner through dense walls of text, NeuroRead adapts typography, focus pacing, audio synchronization, and conceptual structure in real time.

---

## The Problem

Academic textbooks, research papers, and technical documentation are overwhelmingly built for neurotypical reading patterns:
- **Visual crowding & glare** cause line-skipping and fatigue for readers with dyslexia.
- **Unbroken walls of text** trigger cognitive overload and loss of focus for learners with ADHD.
- **Dense domain jargon** creates steep comprehension barriers for non-native English students.

---

## Key Features

### 1. Zero-Friction Onboarding (1-Click Interactive Demos + PDF/Text Import)
- **3 curated interactive study demos** ready on launch (*Neuroscience: Synaptic Plasticity & Working Memory*, *History: The Printing Revolution*, *Technical Docs: Raft Distributed Consensus*).
- **Paste Custom Text** modal or **Client-Side PDF Upload** powered by `pdfjs-dist` — automatically parsed into micro-cards, focus checkpoints, and a visual concept map.

### 2. Real-Time Accessibility Toolbar
- **4 Stress-Reducing Themes:** Clean White, Warm Cream (`#FAF6EE`), Calm Mint (`#EBF5EE`), and low-halation Night Dark (`#111418`).
- **Typography & Spacing Controls:** Switch between **Sans** (`Plus Jakarta Sans`), **Dyslexia-Friendly** (`Lexend`), and **Monospace** (`JetBrains Mono`), with live sliders for font size, line height, and letter spacing.
- **Bionic Reading Toggle:** Bolds the leading 40–50% fixation point of every word to anchor eye saccades and sustain reading momentum.
- **Reading Ruler:** Translucent focus band that tracks the pointer or `↑`/`↓` arrow keys while gently dimming surrounding lines.

### 3. ADHD Focus Mode (Micro-Cards & Dopamine Checkpoints)
- Breaks dense passages into **2–3 sentence micro-cards** with estimated reading duration and a live progress bar.
- Surfaces a **1-question interactive Focus Check** after every 3 cards with instant feedback and streak tracking.

### 4. Synced Text-to-Speech (`AudioPlayer`)
- Browser-native `window.speechSynthesis` playback at **0.75x, 1x, 1.25x, and 1.5x** speeds.
- Sentence-by-sentence synchronization with active sentence and word-boundary highlighting across both Standard Reader and ADHD Card modes.

### 5. AI Comprehension Assistant & Visual Concept Map
- **Click any word or highlight any phrase** to open a viewport-aware assistant popover with **Explain Simply (ELI12)** and **Translate** (Spanish, French, German, Russian, Mandarin, Arabic) plus audio playback.
- **Visual Map Tab:** Interactive pan-and-zoom SVG concept graph showing how core ideas, mechanisms, and outcomes connect, with full keyboard node navigation.
- **Resilient Smart Fallback:** Works out of the box with **zero API keys** using built-in rich glossaries, contextual extraction, and deterministic concept mapping; upgrades automatically to **Gemini** (`GEMINI_API_KEY`) or **OpenAI** (`OPENAI_API_KEY`) when configured in `.env.local`.

---

## Tech Stack & Architecture

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + CSS Custom Properties (`color-scheme`, `forced-colors`, `prefers-reduced-motion`)
- **Icons:** Lucide React
- **PDF Parsing:** `pdfjs-dist` (100% client-side extraction)

```text
src/
├── app/
│   ├── api/ai/route.ts         # Server AI endpoint (Gemini / OpenAI + smart local fallback)
│   ├── globals.css             # Theme tokens, focus rings, font families, accessibility CSS
│   ├── layout.tsx              # Next/font loading (Plus Jakarta Sans, Lexend, JetBrains Mono)
│   └── page.tsx                # Main adaptive studio workspace
├── components/
│   ├── modes/                  # StandardView, AdhdCardDeck, QuizCard, ConceptMap
│   ├── reader/                 # BionicText, DyslexiaWrapper, ReadingRuler, AudioPlayer, TermPopover
│   ├── toolbar/                # AccessibilityToolbar, DocumentPicker
│   └── ui/                     # Accessible ToggleButton and LabeledSlider primitives
├── data/
│   └── demoSamples.ts          # 3 rich interactive study samples with quizzes, glossaries & maps
├── lib/
│   ├── aiClient.ts             # Resilient client for /api/ai
│   ├── bionic.ts               # Pure Bionic Reading word-fixation engine
│   ├── pdfParser.ts            # Client-side PDF text extraction via pdfjs-dist
│   └── textChunker.ts          # Micro-card chunker, fallback quiz & concept map generator
└── types/
    └── reader.ts               # Strict TypeScript interfaces
```

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **(Optional) Enable live LLM explanations & translations:**
   Copy `.env.example` to `.env.local` and add either a Gemini or OpenAI API key:
   ```bash
   cp .env.example .env.local
   ```
   > **Note:** NeuroRead runs completely without any API key using its smart local fallback engine.

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Production build & lint check:**
   ```bash
   npx tsc --noEmit && npm run lint && npm run build
   ```
