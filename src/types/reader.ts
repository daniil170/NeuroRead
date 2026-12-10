export type ReaderTheme = "white" | "cream" | "mint" | "dark";

export type ReaderFont = "sans" | "mono" | "dyslexic";

export type ReaderMode = "standard" | "adhd" | "map";

export type SpeechRate = 0.75 | 1 | 1.25 | 1.5;

export type TargetLanguage = "Spanish" | "French" | "German" | "Russian" | "Mandarin" | "Arabic";

export interface AccessibilitySettings {
  theme: ReaderTheme;
  font: ReaderFont;
  fontSizeRem: number;
  lineHeight: number;
  letterSpacingEm: number;
  bionicEnabled: boolean;
  rulerEnabled: boolean;
  speechRate: SpeechRate;
  targetLanguage: TargetLanguage;
}

export interface MicroCard {
  id: string;
  index: number;
  text: string;
  sentences: string[];
  keyTakeaway?: string;
  estimatedSeconds: number;
}

export interface QuizQuestion {
  id: string;
  afterCardIndex: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type ConceptCategory = "core" | "mechanism" | "outcome" | "example";

export interface ConceptNode {
  id: string;
  label: string;
  category: ConceptCategory;
  summary: string;
  x: number;
  y: number;
}

export interface ConceptEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

export interface ConceptGraph {
  title: string;
  nodes: ConceptNode[];
  edges: ConceptEdge[];
}

export interface GlossaryEntry {
  term: string;
  eli12: string;
  translations: Partial<Record<TargetLanguage, string>>;
}

export type DocumentCategory =
  | "Neuroscience"
  | "History"
  | "Technical Docs"
  | "Custom Text"
  | "PDF Upload";

export interface ReaderDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  readingTimeMinutes: number;
  summary: string;
  content: string;
  cards: MicroCard[];
  quizzes: QuizQuestion[];
  conceptMap: ConceptGraph;
  glossary: Record<string, GlossaryEntry>;
}

export type RecallQuest =
  | {
      id: string;
      type: "conclusion";
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }
  | {
      id: string;
      type: "sequence";
      prompt: string;
      correctOrder: string[];
      explanation: string;
    }
  | {
      id: string;
      type: "true-myth";
      prompt: string;
      statement: string;
      isTrue: boolean;
      explanation: string;
    };

export type AiActionType =
  | "eli12"
  | "translate"
  | "concept-map"
  | "recall-quests"
  | "tldr";

export interface AiRequestPayload {
  action: AiActionType;
  selection?: string;
  context?: string;
  targetLanguage?: TargetLanguage;
  fullText?: string;
  title?: string;
}

export interface AiExplainResponse {
  mode: "ai" | "fallback";
  provider?: "gemini" | "openai" | "local";
  explanation?: string;
  translation?: string;
  conceptMap?: ConceptGraph;
  quests?: RecallQuest[];
  takeaways?: string[];
}
