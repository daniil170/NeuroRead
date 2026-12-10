import {
  generateFallbackConceptMap,
  generateFallbackRecallQuests,
  generateFallbackTakeaways,
} from "@/lib/textChunker";
import type {
  AiExplainResponse,
  AiRequestPayload,
  GlossaryEntry,
  ReaderDocument,
  TargetLanguage,
} from "@/types/reader";

function lookupDocumentGlossary(
  doc: ReaderDocument,
  selection: string
): GlossaryEntry | null {
  const normalized = selection.trim().toLowerCase();
  if (!normalized) return null;

  for (const [key, entry] of Object.entries(doc.glossary)) {
    if (
      key === normalized ||
      key.includes(normalized) ||
      normalized.includes(key)
    ) {
      return entry;
    }
  }
  return null;
}

/**
 * Queries /api/ai safely with instant document-glossary fast-path
 * and resilient client-side fallback if offline.
 */
export async function requestAiAssist(
  payload: AiRequestPayload,
  activeDoc?: ReaderDocument
): Promise<AiExplainResponse> {
  if (activeDoc && payload.selection) {
    const localHit = lookupDocumentGlossary(activeDoc, payload.selection);
    if (localHit) {
      if (payload.action === "eli12") {
        return {
          mode: "fallback",
          provider: "local",
          explanation: localHit.eli12,
        };
      }
      if (payload.action === "translate") {
        const lang: TargetLanguage = payload.targetLanguage ?? "Spanish";
        const translated = localHit.translations[lang];
        if (translated) {
          return {
            mode: "fallback",
            provider: "local",
            translation: translated,
          };
        }
      }
    }
  }

  try {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`AI endpoint error ${res.status}`);
    }
    return (await res.json()) as AiExplainResponse;
  } catch {
    if (payload.action === "concept-map") {
      return {
        mode: "fallback",
        provider: "local",
        conceptMap: generateFallbackConceptMap(
          payload.title ?? "Concept Map",
          payload.fullText ?? ""
        ),
      };
    }

    if (payload.action === "recall-quests") {
      return {
        mode: "fallback",
        provider: "local",
        quests: generateFallbackRecallQuests(
          payload.title ?? "Study Passage",
          payload.fullText ?? ""
        ),
      };
    }

    if (payload.action === "tldr") {
      return {
        mode: "fallback",
        provider: "local",
        takeaways: generateFallbackTakeaways(payload.fullText ?? ""),
      };
    }

    if (payload.action === "translate") {
      return {
        mode: "fallback",
        provider: "local",
        translation: `[${payload.targetLanguage ?? "Spanish"}]: "${payload.selection ?? ""}"`,
      };
    }

    return {
      mode: "fallback",
      provider: "local",
      explanation: `"${payload.selection ?? "This concept"}" is a central term in the passage—try reading the sentence before and after it to see what causes or changes it.`,
    };
  }
}
