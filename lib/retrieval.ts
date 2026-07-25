import type { ChunkRecord, ChatSource } from "./types";
import { getAllChunks } from "./repository";

const STOP_WORDS = new Set([
  "a", "al", "algo", "con", "como", "cual", "cuando", "de", "del", "desde", "donde", "el", "en", "es", "esta", "este", "la", "las", "lo", "los", "me", "para", "por", "que", "se", "si", "su", "sus", "un", "una", "y", "qué", "cómo", "cuál", "dónde", "cuándo", "puede", "puedo", "quiero",
]);

const tokenize = (value: string) =>
  value
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));

function scoreChunk(query: string, chunk: ChunkRecord) {
  const queryTokens = tokenize(query);
  const content = chunk.content.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const unique = new Set(queryTokens);
  const matched = [...unique].filter((token) => content.includes(token));
  const overlap = unique.size ? matched.length / unique.size : 0;
  const phrase = query.trim().length > 8 && content.includes(query.trim().toLocaleLowerCase("es")) ? 0.35 : 0;
  const title = tokenize(`${chunk.documentName} ${chunk.sourceLocator}`).filter((token) => unique.has(token)).length;
  return overlap * 0.75 + phrase + Math.min(title * 0.05, 0.15);
}

export async function retrieveRelevantChunks(query: string, limit = 6) {
  const chunks = await getAllChunks();
  return chunks
    .map((chunk) => ({ chunk, score: scoreChunk(query, chunk) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function toSources(results: Array<{ chunk: ChunkRecord; score: number }>): ChatSource[] {
  return results.map(({ chunk, score }) => ({
    documentId: chunk.documentId,
    documentName: chunk.documentName,
    category: chunk.category,
    locator: chunk.sourceLocator,
    excerpt: chunk.content.slice(0, 220).replace(/\s+/g, " "),
    context: chunk.content,
    score: Math.round(score * 100) / 100,
  }));
}
