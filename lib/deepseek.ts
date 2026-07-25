import { config } from "./config";
import type { ChatSource } from "./types";

type ChatTurn = { role: "user" | "assistant"; content: string };

function buildContext(sources: ChatSource[]) {
  return sources
    .map((source, index) => `[${index + 1}] ${source.documentName} — ${source.locator}\n${source.context ?? source.excerpt}`)
    .join("\n\n");
}

export async function answerWithDeepSeek(question: string, history: ChatTurn[], sources: ChatSource[]) {
  if (!config.deepseek.apiKey) return extractiveFallback(question, sources);

  const context = buildContext(sources);
  const system = `Eres Nexo, el agente de conocimiento interno de una empresa. Responde en español claro, breve y accionable.
Reglas estrictas:
- Usa únicamente la información del CONTEXTO proporcionado.
- Si el contexto no alcanza para responder, dilo explícitamente y pide que carguen el documento adecuado.
- No inventes políticas, cifras, fechas, nombres ni procedimientos.
- Cuando respondas, menciona las fuentes usando [1], [2], etc. Solo usa referencias existentes.
- Diferencia hechos documentados de recomendaciones tuyas.

CONTEXTO:
${context || "No hay documentos cargados o no se encontró contenido relevante."}`;

  const response = await fetch(`${config.deepseek.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.deepseek.apiKey}`,
    },
    body: JSON.stringify({
      model: config.deepseek.model,
      temperature: 0.2,
      max_tokens: 700,
      messages: [{ role: "system", content: system }, ...history.slice(-6), { role: "user", content: question }],
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`DeepSeek respondió ${response.status}: ${detail.slice(0, 200)}`);
  }
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("DeepSeek no devolvió una respuesta válida.");
  return { answer: content, usedFallback: false };
}

function extractiveFallback(question: string, sources: ChatSource[]) {
  if (!sources.length) {
    return {
      answer: "Todavía no encuentro documentos relevantes para responder. Carga un documento interno y vuelve a intentarlo.",
      usedFallback: true,
    };
  }
  const first = sources[0];
  return {
    answer: `Encontré información relacionada en **${first.documentName}** (${first.locator}):\n\n${first.excerpt}\n\nLa respuesta generativa está desactivada porque falta DEEPSEEK_API_KEY.`,
    usedFallback: true,
  };
}
