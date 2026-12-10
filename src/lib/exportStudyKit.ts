import { generateFallbackTakeaways } from "@/lib/textChunker";
import type { ReaderDocument, TargetLanguage } from "@/types/reader";

/**
 * Generates a clean Markdown study kit from the active document,
 * including 3 key takeaways, micro-card notes, glossary, quizzes, and concept links.
 */
export function buildStudyKitMarkdown(
  doc: ReaderDocument,
  takeaways: string[] | null,
  targetLanguage: TargetLanguage
): string {
  const keyTakeaways =
    takeaways && takeaways.length > 0
      ? takeaways
      : generateFallbackTakeaways(doc.content);

  const lines: string[] = [
    `# ${doc.title} — NeuroRead Study Kit`,
    "",
    `- **Category:** ${doc.category}`,
    `- **Estimated Reading Time:** ${doc.readingTimeMinutes} min`,
    `- **Micro-Cards:** ${doc.cards.length}`,
    "",
    "## 3 Key Takeaways (10-Second Summary)",
    ...keyTakeaways.map((item, idx) => `${idx + 1}. ${item}`),
    "",
    "## Chunked Study Notes",
    ...doc.cards.map(
      (card, idx) =>
        `### Card ${idx + 1}${card.keyTakeaway ? ` — ${card.keyTakeaway}` : ""}\n${card.text}`
    ),
    "",
  ];

  const glossaryEntries = Object.values(doc.glossary);
  if (glossaryEntries.length > 0) {
    lines.push("## Simplified Glossary & Translations");
    for (const entry of glossaryEntries) {
      const translated = entry.translations[targetLanguage];
      lines.push(
        `- **${entry.term}**${translated ? ` (${targetLanguage}: *${translated}*)` : ""}: ${entry.eli12}`
      );
    }
    lines.push("");
  }

  if (doc.quizzes.length > 0) {
    lines.push("## Focus Check Quizzes");
    doc.quizzes.forEach((quiz, idx) => {
      lines.push(
        `### Question ${idx + 1}`,
        quiz.question,
        ...quiz.options.map(
          (opt, oIdx) =>
            `- [${oIdx === quiz.correctIndex ? "x" : " "}] ${opt}`
        ),
        `> **Explanation:** ${quiz.explanation}`,
        ""
      );
    });
  }

  if (doc.conceptMap.edges.length > 0) {
    const nodeMap = new Map(doc.conceptMap.nodes.map((n) => [n.id, n.label]));
    lines.push("## Concept Map Connections");
    for (const edge of doc.conceptMap.edges) {
      const from = nodeMap.get(edge.source) ?? edge.source;
      const to = nodeMap.get(edge.target) ?? edge.target;
      lines.push(`- **${from}** *${edge.label}* **${to}**`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

/**
 * Triggers a client-side download of the Study Kit Markdown file.
 */
export function downloadStudyKitMarkdown(
  doc: ReaderDocument,
  takeaways: string[] | null,
  targetLanguage: TargetLanguage
): void {
  const markdown = buildStudyKitMarkdown(doc, takeaways, targetLanguage);
  const slug = doc.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");
  link.href = url;
  link.download = `${slug || "neuroread"}-study-kit.md`;
  window.document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
