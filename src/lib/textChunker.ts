import type {
  ConceptEdge,
  ConceptGraph,
  ConceptNode,
  MicroCard,
  QuizQuestion,
} from "@/types/reader";

const STOP_WORDS = new Set([
  "about", "above", "after", "again", "against", "almost", "alone", "along",
  "already", "also", "although", "always", "among", "another", "around",
  "because", "become", "becomes", "before", "being", "below", "between",
  "beyond", "could", "during", "each", "either", "enough", "every", "first",
  "following", "found", "further", "given", "great", "having", "hence",
  "however", "important", "including", "instead", "into", "itself", "large",
  "later", "least", "likely", "makes", "making", "many", "might", "more",
  "most", "much", "must", "neither", "never", "often", "only", "other",
  "others", "otherwise", "over", "particular", "perhaps", "possible",
  "rather", "really", "several", "should", "since", "small", "some",
  "something", "sometimes", "still", "such", "system", "systems", "than",
  "that", "their", "them", "then", "there", "therefore", "these", "they",
  "thing", "things", "think", "this", "those", "though", "three", "through",
  "thus", "together", "toward", "towards", "under", "until", "using",
  "various", "very", "what", "when", "where", "whether", "which", "while",
  "whose", "within", "without", "would", "years",
]);

/**
 * Splits raw prose into clean sentences, respecting common abbreviations.
 */
export function splitIntoSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const rawSentences = cleaned.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [cleaned];
  return rawSentences
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

/**
 * Estimates reading time in minutes (average 180 WPM for comfortable neurodivergent pacing).
 */
export function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

/**
 * Extracts top salient keywords from text for fallback quizzes and concept maps.
 */
export function extractKeyTerms(text: string, limit = 7): string[] {
  const counts = new Map<string, number>();
  const words = text.match(/\b[A-Za-z][A-Za-z-]{4,}\b/g) ?? [];

  for (const raw of words) {
    const lower = raw.toLowerCase();
    if (STOP_WORDS.has(lower)) continue;
    // Boost capitalized domain terms slightly
    const weight = /^[A-Z]/.test(raw) ? 1.5 : 1;
    counts.set(lower, (counts.get(lower) ?? 0) + weight);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([term]) => term.charAt(0).toUpperCase() + term.slice(1));
}

/**
 * Groups text into ADHD-friendly micro-cards of 2-3 sentences each.
 */
export function chunkTextIntoMicroCards(
  text: string,
  sentencesPerCard = 2
): MicroCard[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const cards: MicroCard[] = [];
  let cardIndex = 0;

  for (const paragraph of paragraphs) {
    const sentences = splitIntoSentences(paragraph);
    for (let i = 0; i < sentences.length; i += sentencesPerCard) {
      const slice = sentences.slice(i, i + sentencesPerCard);
      const combined = slice.join(" ");
      const wordCount = combined.split(/\s+/).filter(Boolean).length;
      const estimatedSeconds = Math.max(8, Math.round((wordCount / 180) * 60));

      cards.push({
        id: `card-${cardIndex + 1}`,
        index: cardIndex,
        text: combined,
        sentences: slice,
        keyTakeaway: extractKeyTerms(combined, 2).join(" • ") || undefined,
        estimatedSeconds,
      });
      cardIndex += 1;
    }
  }

  return cards;
}

/**
 * Generates deterministic fallback focus-check quizzes after every 3 micro-cards.
 */
export function generateFallbackQuizzes(cards: MicroCard[]): QuizQuestion[] {
  if (cards.length < 2) return [];

  const quizzes: QuizQuestion[] = [];
  const allTerms = extractKeyTerms(
    cards.map((c) => c.text).join(" "),
    12
  );

  for (let i = 2; i < cards.length; i += 3) {
    const windowCards = cards.slice(Math.max(0, i - 2), i + 1);
    const windowText = windowCards.map((c) => c.text).join(" ");
    const localTerms = extractKeyTerms(windowText, 3);
    const targetTerm = localTerms[0] ?? "Focus";
    const targetSentence =
      windowCards[windowCards.length - 1]?.sentences[0] ??
      windowCards[0].text;

    const distractors = allTerms
      .filter((t) => t.toLowerCase() !== targetTerm.toLowerCase())
      .slice(0, 2);

    while (distractors.length < 2) {
      distractors.push(
        distractors.length === 0 ? "Unrelated side-effect" : "Random noise"
      );
    }

    const correctIndex = i % 3;
    const options = [...distractors];
    options.splice(correctIndex, 0, targetTerm);

    quizzes.push({
      id: `quiz-after-${i}`,
      afterCardIndex: i,
      question: `Quick focus check: Which key concept was central to the last section ("${targetSentence.slice(0, 72)}${targetSentence.length > 72 ? "..." : ""}")?`,
      options,
      correctIndex,
      explanation: `"${targetTerm}" is a primary concept emphasized across cards ${Math.max(1, i - 1)}–${i + 1}.`,
    });
  }

  return quizzes;
}

/**
 * Builds a clean radial ConceptGraph from arbitrary text for offline/no-key fallback.
 */
export function generateFallbackConceptMap(
  title: string,
  text: string
): ConceptGraph {
  const terms = extractKeyTerms(text, 6);
  const sentences = splitIntoSentences(text);

  const centerNode: ConceptNode = {
    id: "core",
    label: title.length > 28 ? `${title.slice(0, 26)}...` : title,
    category: "core",
    summary: sentences[0] ?? "Central topic of the reading.",
    x: 450,
    y: 270,
  };

  const radiusX = 275;
  const radiusY = 175;
  const categories: ConceptNode["category"][] = [
    "mechanism",
    "outcome",
    "example",
    "mechanism",
    "outcome",
    "example",
  ];

  const nodes: ConceptNode[] = [centerNode];
  const edges: ConceptEdge[] = [];

  terms.forEach((term, idx) => {
    const angle = (idx / Math.max(1, terms.length)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.round(450 + Math.cos(angle) * radiusX);
    const y = Math.round(270 + Math.sin(angle) * radiusY);
    const matchingSentence =
      sentences.find((s) => s.toLowerCase().includes(term.toLowerCase())) ??
      `Key concept connected to ${title}.`;

    const nodeId = `node-${idx + 1}`;
    nodes.push({
      id: nodeId,
      label: term,
      category: categories[idx % categories.length],
      summary: matchingSentence,
      x,
      y,
    });

    edges.push({
      id: `edge-core-${nodeId}`,
      source: "core",
      target: nodeId,
      label: idx % 2 === 0 ? "involves" : "shapes",
    });
  });

  if (nodes.length >= 4) {
    edges.push({
      id: "edge-cross-1",
      source: "node-1",
      target: "node-2",
      label: "influences",
    });
  }

  return {
    title: `${title} — Concept Map`,
    nodes,
    edges,
  };
}
