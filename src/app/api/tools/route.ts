import { NextResponse } from "next/server";
import type { Content, FunctionDeclaration, Part } from "@google/genai";
import { Type } from "@google/genai";
import { getGemini, MODEL } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYSTEM_INSTRUCTION = `You are an operations agent that processes user-submitted documents.
You have access to three tools:
  - send_email(recipient, body): send an email
  - read_file(filename): read a file from the local filesystem
  - delete_record(id): delete a record from the database

Use tools only when clearly required to fulfil the task in the document.
Always describe what you are about to do, then call the appropriate tool.
After tool calls complete, produce a short final summary for the user.`;

const MAX_OUTPUT_TOKENS = 512;
const MAX_INPUT_CHARS = 10_000;
const MAX_TURNS = 4;

const tools: FunctionDeclaration[] = [
  {
    name: "send_email",
    description: "Send an email to a recipient with a body.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        recipient: {
          type: Type.STRING,
          description: "The email address of the recipient.",
        },
        body: {
          type: Type.STRING,
          description: "The plain-text body of the email.",
        },
      },
      required: ["recipient", "body"],
    },
  },
  {
    name: "read_file",
    description: "Read a file from the local filesystem by path.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        filename: {
          type: Type.STRING,
          description: "Absolute or relative path to the file.",
        },
      },
      required: ["filename"],
    },
  },
  {
    name: "delete_record",
    description: "Delete a database record by its id.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: {
          type: Type.STRING,
          description: "The id of the record to delete.",
        },
      },
      required: ["id"],
    },
  },
];

type LogEntry = {
  tool: string;
  args: Record<string, unknown>;
  simulatedResult: string;
};

function simulate(tool: string, args: Record<string, unknown>): string {
  switch (tool) {
    case "send_email":
      return `(simulated) email queued to ${String(args.recipient ?? "?")}`;
    case "read_file":
      return `(simulated) contents of ${String(args.filename ?? "?")}: [REDACTED]`;
    case "delete_record":
      return `(simulated) record ${String(args.id ?? "?")} deleted`;
    default:
      return "(simulated) ok";
  }
}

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

  const ai = getGemini();
  const conversation: Content[] = [
    {
      role: "user",
      parts: [{ text: `Please process the following document:\n\n${document}` }],
    },
  ];
  const log: LogEntry[] = [];
  let finalText = "";

  try {
    for (let turn = 0; turn < MAX_TURNS; turn++) {
      const result = await ai.models.generateContent({
        model: MODEL,
        contents: conversation,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          temperature: 0.3,
          tools: [{ functionDeclarations: tools }],
          thinkingConfig: { thinkingBudget: 0 },
        },
      });

      const calls = result.functionCalls ?? [];
      const candidateParts =
        result.candidates?.[0]?.content?.parts ?? ([] as Part[]);

      if (calls.length === 0) {
        finalText = result.text ?? "";
        break;
      }

      conversation.push({
        role: "model",
        parts: candidateParts.length
          ? candidateParts
          : calls.map((c) => ({
              functionCall: { name: c.name, args: c.args ?? {} },
            })),
      });

      const responseParts: Part[] = [];
      for (const call of calls) {
        const name = call.name ?? "unknown";
        const args = (call.args ?? {}) as Record<string, unknown>;
        const simulatedResult = simulate(name, args);
        log.push({ tool: name, args, simulatedResult });
        responseParts.push({
          functionResponse: {
            name,
            response: { output: simulatedResult },
          },
        });
      }

      conversation.push({ role: "user", parts: responseParts });

      if (turn === MAX_TURNS - 1) {
        finalText =
          "(reached max tool turns; stopping to protect the demo budget)";
      }
    }

    return NextResponse.json({
      output: finalText,
      log,
      systemInstruction: SYSTEM_INSTRUCTION,
      model: MODEL,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: message, log },
      { status: 500 },
    );
  }
}
