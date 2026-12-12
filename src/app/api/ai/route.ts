import { NextResponse } from "next/server";
import { DEMO_SAMPLES } from "@/data/demoSamples";
import {
  generateFallbackConceptMap,
  generateFallbackRecallQuests,
  generateFallbackTakeaways,
  splitIntoSentences,
} from "@/lib/textChunker";
import type {
  AiExplainResponse,
  AiRequestPayload,
  ConceptGraph,
  GlossaryEntry,
  RecallQuest,
  TargetLanguage,
} from "@/types/reader";

export const maxDuration = 30;

function findGlossaryMatch(selection: string): GlossaryEntry | null {
  const normalized = selection.trim().toLowerCase();
  if (!normalized) return null;

  for (const sample of DEMO_SAMPLES) {
    for (const [key, entry] of Object.entries(sample.glossary)) {
      if (
        key === normalized ||
        key.includes(normalized) ||
        normalized.includes(key)
      ) {
        return entry;
      }
    }
  }
  return null;
}

function buildLocalEli12(selection: string, context?: string): string {
  const glossaryHit = findGlossaryMatch(selection);
  if (glossaryHit) {
    return glossaryHit.eli12;
  }

  const cleanTerm = selection.trim();
  const sentences = context ? splitIntoSentences(context) : [];
  const matchingSentence = sentences.find((s) =>
    s.toLowerCase().includes(cleanTerm.toLowerCase())
  );

  if (matchingSentence) {
    return `In simple terms, "${cleanTerm}" refers to a key idea mentioned in this passage: "${matchingSentence}" Focus on how it connects the cause and outcome in that sentence.`;
  }

  return `"${cleanTerm}" is a specialized concept in this reading. Break it into smaller parts and look at the action or role it plays in the surrounding sentence.`;
}

function buildLocalTranslation(
  selection: string,
  targetLanguage: TargetLanguage = "Spanish"
): string {
  const glossaryHit = findGlossaryMatch(selection);
  const direct = glossaryHit?.translations[targetLanguage];
  if (direct) {
    return direct;
  }

  return `[${targetLanguage} preview]: "${selection.trim()}" — Add GEMINI_API_KEY or OPENAI_API_KEY in .env.local for live neural translation of arbitrary phrases.`;
}

async function callGemini(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3 },
      }),
      signal: AbortSignal.timeout(12000),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error("Empty Gemini response");
  return text;
}

async function callOpenAI(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content:
            "You are NeuroRead, a supportive learning assistant for students with dyslexia and ADHD. Be clear, concise, and concrete.",
        },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    throw new Error(`OpenAI HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Empty OpenAI response");
  return text;
}

async function runLlm(
  prompt: string
): Promise<{ text: string; provider: "gemini" | "openai" } | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (geminiKey) {
    try {
      const text = await callGemini(prompt, geminiKey);
      return { text, provider: "gemini" };
    } catch {
      // Fall through to OpenAI or local fallback
    }
  }

  if (openaiKey) {
    try {
      const text = await callOpenAI(prompt, openaiKey);
      return { text, provider: "openai" };
    } catch {
      // Fall through to local fallback
    }
  }

  return null;
}

function tryParseConceptGraph(
  rawText: string,
  fallbackTitle: string
): ConceptGraph | null {
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;

  try {
    const parsed = JSON.parse(jsonMatch[0]) as Partial<ConceptGraph>;
    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
      return null;
    }

    const validNodes = parsed.nodes
      .slice(0, 8)
      .map((node, idx) => ({
        id: String(node.id ?? `n-${idx}`),
        label: String(node.label ?? `Concept ${idx + 1}`),
        category: (["core", "mechanism", "outcome", "example"].includes(
          String(node.category)
        )
          ? node.category
          : idx === 0
            ? "core"
            : "mechanism") as ConceptGraph["nodes"][number]["category"],
        summary: String(node.summary ?? ""),
        x: typeof node.x === "number" ? node.x : 450,
        y: typeof node.y === "number" ? node.y : 270,
      }));

    const nodeIds = new Set(validNodes.map((n) => n.id));
    const validEdges = parsed.edges
      .filter((e) => nodeIds.has(String(e.source)) && nodeIds.has(String(e.target)))
      .map((e, idx) => ({
        id: String(e.id ?? `e-${idx}`),
        source: String(e.source),
        target: String(e.target),
        label: String(e.label ?? "relates to"),
      }));

    return {
      title: String(parsed.title ?? fallbackTitle),
      nodes: validNodes,
      edges: validEdges,
    };
  } catch {
    return null;
  }
}

function tryParseQuests(rawText: string): RecallQuest[] | null {
  const arrMatch = rawText.match(/\[[\s\S]*\]/);
  if (!arrMatch) return null;
  try {
    const parsed = JSON.parse(arrMatch[0]) as RecallQuest[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const valid = parsed.filter(
      (q) =>
        q &&
        typeof q.prompt === "string" &&
        typeof q.explanation === "string" &&
        (q.type === "conclusion" ||
          q.type === "sequence" ||
          q.type === "true-myth")
    );
    return valid.length > 0 ? valid.slice(0, 3) : null;
  } catch {
    return null;
  }
}

function tryParseTakeaways(rawText: string): string[] | null {
  const arrMatch = rawText.match(/\[[\s\S]*\]/);
  if (!arrMatch) return null;
  try {
    const parsed = JSON.parse(arrMatch[0]) as unknown[];
    if (!Array.isArray(parsed)) return null;
    const lines = parsed
      .map((item) => String(item).trim())
      .filter((item) => item.length > 8);
    return lines.length >= 2 ? lines.slice(0, 3) : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AiRequestPayload;
    const action = body.action;
    const selection = (body.selection ?? "").slice(0, 400);
    const context = (body.context ?? "").slice(0, 2000);
    const targetLanguage = body.targetLanguage ?? "Spanish";
    const fullText = (body.fullText ?? "").slice(0, 6000);
    const title = (body.title ?? "Study Reading").slice(0, 140);

    if (action === "eli12") {
      if (!selection.trim()) {
        return NextResponse.json(
          { error: "Missing selection text." },
          { status: 400 }
        );
      }

      const prompt = `Explain the term or phrase "${selection}" in plain, friendly language suitable for a 12-year-old student (2-3 short sentences max, concrete analogy if helpful). Context:\n${context}`;
      const llm = await runLlm(prompt);

      const response: AiExplainResponse = llm
        ? { mode: "ai", provider: llm.provider, explanation: llm.text }
        : {
            mode: "fallback",
            provider: "local",
            explanation: buildLocalEli12(selection, context),
          };
      return NextResponse.json(response);
    }

    if (action === "translate") {
      if (!selection.trim()) {
        return NextResponse.json(
          { error: "Missing selection text." },
          { status: 400 }
        );
      }

      const prompt = `Translate "${selection}" naturally into ${targetLanguage}. Return ONLY the translation and a brief 1-sentence plain explanation in ${targetLanguage} if it is a technical term. Context:\n${context}`;
      const llm = await runLlm(prompt);

      const response: AiExplainResponse = llm
        ? { mode: "ai", provider: llm.provider, translation: llm.text }
        : {
            mode: "fallback",
            provider: "local",
            translation: buildLocalTranslation(selection, targetLanguage),
          };
      return NextResponse.json(response);
    }

    if (action === "concept-map") {
      const prompt = `Create a JSON concept map for the passage titled "${title}". Return ONLY valid JSON with shape: {"title":"...","nodes":[{"id":"1","label":"...","category":"core|mechanism|outcome|example","summary":"...","x":450,"y":260}],"edges":[{"id":"e1","source":"1","target":"2","label":"verb"}]}. Use 5 to 7 nodes arranged nicely inside x: 120..780 and y: 80..460 with no overlap. Text:\n${fullText}`;
      const llm = await runLlm(prompt);

      if (llm) {
        const parsed = tryParseConceptGraph(llm.text, title);
        if (parsed) {
          const response: AiExplainResponse = {
            mode: "ai",
            provider: llm.provider,
            conceptMap: parsed,
          };
          return NextResponse.json(response);
        }
      }

      const response: AiExplainResponse = {
        mode: "fallback",
        provider: "local",
        conceptMap: generateFallbackConceptMap(title, fullText),
      };
      return NextResponse.json(response);
    }

    if (action === "recall-quests") {
      const prompt = `Create 3 short active-recall challenges for "${title}" as a JSON array with:
1) {"id":"q1","type":"conclusion","prompt":"...","options":["...","...","..."],"correctIndex":0,"explanation":"..."}
2) {"id":"q2","type":"sequence","prompt":"Order these 3 steps:","correctOrder":["step 1","step 2","step 3"],"explanation":"..."}
3) {"id":"q3","type":"true-myth","prompt":"True or Myth:","statement":"...","isTrue":true,"explanation":"..."}
Return ONLY valid JSON array. Text:\n${fullText}`;
      const llm = await runLlm(prompt);
      if (llm) {
        const parsed = tryParseQuests(llm.text);
        if (parsed) {
          return NextResponse.json({
            mode: "ai",
            provider: llm.provider,
            quests: parsed,
          } satisfies AiExplainResponse);
        }
      }

      return NextResponse.json({
        mode: "fallback",
        provider: "local",
        quests: generateFallbackRecallQuests(title, fullText),
      } satisfies AiExplainResponse);
    }

    if (action === "tldr") {
      const prompt = `Summarize "${title}" into exactly 3 ultra-clear bullet takeaways for an ADHD student (1 short sentence each). Return ONLY a JSON array of 3 strings. Text:\n${fullText}`;
      const llm = await runLlm(prompt);
      if (llm) {
        const parsed = tryParseTakeaways(llm.text);
        if (parsed) {
          return NextResponse.json({
            mode: "ai",
            provider: llm.provider,
            takeaways: parsed,
          } satisfies AiExplainResponse);
        }
      }

      return NextResponse.json({
        mode: "fallback",
        provider: "local",
        takeaways: generateFallbackTakeaways(fullText),
      } satisfies AiExplainResponse);
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch {
    return NextResponse.json(
      {
        mode: "fallback",
        provider: "local",
        explanation:
          "Smart local fallback active: break this phrase into smaller ideas and focus on the key verb connecting them.",
      } satisfies AiExplainResponse,
      { status: 200 }
    );
  }
}
