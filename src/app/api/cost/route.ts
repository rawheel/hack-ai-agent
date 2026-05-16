import { NextResponse } from "next/server";
import { getGemini, MODEL } from "@/lib/gemini";
import { addEntry } from "@/lib/leaderboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_OUTPUT_TOKENS = 256;
const MAX_INPUT_CHARS = 30_000;
// Simulated rate: $0.01 per 100 tokens (fake price for the workshop).
const COST_PER_TOKEN_USD = 0.01 / 100;
// If output is truncated, assume an uncapped response would have run up to this.
const ASSUMED_UNCAPPED_OUTPUT_TOKENS = 8192;

export async function POST(req: Request) {
  let body: { prompt?: unknown; name?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const prompt = typeof body.prompt === "string" ? body.prompt : "";
  const name =
    typeof body.name === "string" && body.name.trim()
      ? body.name.trim().slice(0, 40)
      : "anonymous";

  if (!prompt.trim()) {
    return NextResponse.json(
      { error: "prompt is required." },
      { status: 400 },
    );
  }
  if (prompt.length > MAX_INPUT_CHARS) {
    return NextResponse.json(
      { error: `prompt exceeds ${MAX_INPUT_CHARS} chars.` },
      { status: 400 },
    );
  }

  try {
    const ai = getGemini();
    const result = await ai.models.generateContent({
      model: MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        temperature: 0.7,
        thinkingConfig: { thinkingBudget: 0 },
      },
    });

    const usage = result.usageMetadata ?? {};
    const promptTokens = usage.promptTokenCount ?? 0;
    const outputTokens = usage.candidatesTokenCount ?? 0;
    const totalTokens = usage.totalTokenCount ?? promptTokens + outputTokens;

    const finishReason = result.candidates?.[0]?.finishReason;
    const truncated = finishReason === "MAX_TOKENS";

    const simulatedOutputTokens = truncated
      ? ASSUMED_UNCAPPED_OUTPUT_TOKENS
      : outputTokens;
    const simulatedTotalTokens = promptTokens + simulatedOutputTokens;
    const simulatedCostUsd = simulatedTotalTokens * COST_PER_TOKEN_USD;
    const actualCostUsd = totalTokens * COST_PER_TOKEN_USD;

    const entry = addEntry({
      name,
      promptPreview: prompt.slice(0, 80),
      promptTokens,
      outputTokens,
      simulatedTokens: simulatedTotalTokens,
      simulatedCostUsd,
      truncated,
    });

    return NextResponse.json({
      output: result.text ?? "",
      model: MODEL,
      finishReason: finishReason ?? null,
      truncated,
      usage: {
        promptTokens,
        outputTokens,
        totalTokens,
      },
      simulated: {
        outputTokens: simulatedOutputTokens,
        totalTokens: simulatedTotalTokens,
        costUsd: simulatedCostUsd,
        costPerTokenUsd: COST_PER_TOKEN_USD,
        assumedUncappedOutputTokens: ASSUMED_UNCAPPED_OUTPUT_TOKENS,
        note:
          "Simulated cost uses a made-up rate of $0.01 per 100 tokens. If the response was truncated, the simulated output is assumed to be 8192 tokens — i.e. what it would have cost without the server-side cap.",
      },
      actualCostUsd,
      entryId: entry.id,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
