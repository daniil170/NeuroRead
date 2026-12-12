import { NextResponse, connection } from "next/server";

export const maxDuration = 30;

const DEFAULT_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"; // George — warm, clear narrator

export async function GET() {
  await connection();
  const hasKey = Boolean(process.env.ELEVENLABS_API_KEY?.trim());
  return NextResponse.json(
    {
      available: hasKey,
      provider: hasKey ? "elevenlabs" : "browser",
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function POST(request: Request) {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { fallback: true, message: "ELEVENLABS_API_KEY is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      text?: string;
      voiceId?: string;
    };
    const text = (body.text ?? "").trim().slice(0, 1500);
    if (!text) {
      return NextResponse.json(
        { error: "Missing text to synthesize." },
        { status: 400 }
      );
    }

    const voiceId =
      body.voiceId?.trim() ||
      process.env.ELEVENLABS_VOICE_ID?.trim() ||
      DEFAULT_VOICE_ID;

    const elevenRes = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
        voiceId
      )}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
          "xi-api-key": apiKey,
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_turbo_v2_5",
          voice_settings: {
            stability: 0.55,
            similarity_boost: 0.78,
            style: 0.15,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!elevenRes.ok) {
      return NextResponse.json(
        { fallback: true, message: `ElevenLabs error ${elevenRes.status}` },
        { status: 502 }
      );
    }

    const audioBuffer = await elevenRes.arrayBuffer();
    return new Response(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { fallback: true, message: "ElevenLabs request failed." },
      { status: 502 }
    );
  }
}
