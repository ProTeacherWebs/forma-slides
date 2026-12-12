import { NextResponse } from "next/server";
import { getGeminiConfig } from "@/lib/llm/gemini-provider";
import { getGroqConfig } from "@/lib/llm/groq-provider";

export const dynamic = "force-dynamic";

export async function GET() {
  const gemini = getGeminiConfig();
  const groq = getGroqConfig();

  return NextResponse.json({
    gemini,
    groq,
    ready: gemini.configured || groq.configured,
  });
}
