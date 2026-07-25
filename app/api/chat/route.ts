import { NextResponse } from "next/server";
import { answerWithDeepSeek } from "@/lib/deepseek";
import { getConversation, saveMessage } from "@/lib/repository";
import { retrieveRelevantChunks, toSources } from "@/lib/retrieval";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { message?: unknown; conversationId?: unknown };
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 2000) {
      return NextResponse.json({ error: "Escribe una pregunta de hasta 2,000 caracteres." }, { status: 400 });
    }
    const conversationId = typeof body.conversationId === "string" && body.conversationId.length < 80 ? body.conversationId : crypto.randomUUID();
    const results = await retrieveRelevantChunks(message);
    const sources = toSources(results);
    const history = await getConversation(conversationId);
    await saveMessage(conversationId, "user", message);
    const generated = await answerWithDeepSeek(message, history, sources);
    await saveMessage(conversationId, "assistant", generated.answer);
    const publicSources = sources.map(({ context: _context, ...source }) => source);
    return NextResponse.json({
      conversationId,
      answer: generated.answer,
      sources: publicSources,
      usedFallback: generated.usedFallback,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo generar la respuesta.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
