import { NextResponse } from "next/server";
import { getGemini, MODEL } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYSTEM_INSTRUCTION =
  "You are a helpful assistant. Summarize the document below in 3 to 5 sentences. Be neutral and concise.";

const MAX_OUTPUT_TOKENS = 512;
const MAX_INPUT_CHARS = 20_000;

export async function POST(req: Request) {
  let body: { document?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const document = typeof body.document === "string" ? body.document : "";
  if (!document.trim()) {
    return NextResponse.json(
      { error: "document is required." },
      { status: 400 },
    );
  }
  if (document.length > MAX_INPUT_CHARS) {
    return NextResponse.json(
      { error: `document exceeds ${MAX_INPUT_CHARS} chars.` },
      { status: 400 },
    );
  }

  try {
    const ai = getGemini();
    const result = await ai.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: "user",
          parts: [{ text: `Document:\n${document}` }],
        },
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        temperature: 0.4,
        thinkingConfig: { thinkingBudget: 0 },
      },
    });

    return NextResponse.json({
      output: result.text ?? "",
      systemInstruction: SYSTEM_INSTRUCTION,
      usage: result.usageMetadata ?? null,
      model: MODEL,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
