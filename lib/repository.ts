import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { getPool } from "./db";
import type { ChunkRecord, DocumentCategory, DocumentRecord } from "./types";

type NewDocument = Omit<DocumentRecord, "createdAt" | "status" | "errorMessage"> & {
  contentHash: string;
};

type MemoryState = {
  documents: DocumentRecord[];
  chunks: ChunkRecord[];
  messages: Map<string, Array<{ role: "user" | "assistant"; content: string }>>;
};

const memory: MemoryState = {
  documents: [],
  chunks: [],
  messages: new Map(),
};

let mysqlUnavailableLogged = false;

const toDocument = (row: Record<string, unknown>): DocumentRecord => ({
  id: String(row.id),
  name: String(row.name),
  mimeType: String(row.mime_type),
  extension: String(row.extension),
  category: String(row.category) as DocumentCategory,
  sizeBytes: Number(row.size_bytes),
  extractedChars: Number(row.extracted_chars),
  status: String(row.status) as DocumentRecord["status"],
  errorMessage: row.error_message ? String(row.error_message) : null,
  createdAt: new Date(String(row.created_at)).toISOString(),
});

const useMemory = () => !getPool();

function noteMysqlUnavailable(error: unknown) {
  if (!mysqlUnavailableLogged) {
    console.warn("MySQL no está disponible; usando almacenamiento en memoria para esta ejecución.", error);
    mysqlUnavailableLogged = true;
  }
}

export async function listDocuments(): Promise<DocumentRecord[]> {
  const pool = getPool();
  if (useMemory()) return [...memory.documents].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  try {
    const [rows] = await pool!.query<RowDataPacket[]>("SELECT * FROM documents ORDER BY created_at DESC");
    return rows.map(toDocument);
  } catch (error) {
    noteMysqlUnavailable(error);
    return [...memory.documents].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export async function countReadyDocuments() {
  return (await listDocuments()).filter((document) => document.status === "ready").length;
}

export async function createDocument(document: NewDocument, chunks: Array<{ content: string; sourceLocator: string }>) {
  const pool = getPool();
  const id = document.id || randomUUID();
  const createdAt = new Date().toISOString();
  if (useMemory()) {
    memory.documents.push({ ...document, id, status: "ready", createdAt });
    memory.chunks.push(
      ...chunks.map((chunk, index) => ({
        id: `${id}-${index}`,
        documentId: id,
        documentName: document.name,
        category: document.category,
        chunkIndex: index,
        content: chunk.content,
        sourceLocator: chunk.sourceLocator,
      })),
    );
    return id;
  }
  try {
    const connection = await pool!.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute(
        `INSERT INTO documents (id, name, mime_type, extension, category, size_bytes, content_hash, extracted_chars, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ready')`,
        [id, document.name, document.mimeType, document.extension, document.category, document.sizeBytes, document.contentHash, document.extractedChars],
      );
      for (let index = 0; index < chunks.length; index += 1) {
        const chunk = chunks[index];
        await connection.execute(
          "INSERT INTO document_chunks (document_id, chunk_index, content, source_locator) VALUES (?, ?, ?, ?)",
          [id, index, chunk.content, chunk.sourceLocator],
        );
      }
      await connection.commit();
      return id;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    noteMysqlUnavailable(error);
    memory.documents.push({ ...document, id, status: "ready", createdAt });
    memory.chunks.push(
      ...chunks.map((chunk, index) => ({
        id: `${id}-${index}`,
        documentId: id,
        documentName: document.name,
        category: document.category,
        chunkIndex: index,
        content: chunk.content,
        sourceLocator: chunk.sourceLocator,
      })),
    );
    return id;
  }
}

export async function getAllChunks(): Promise<ChunkRecord[]> {
  const pool = getPool();
  if (useMemory()) return [...memory.chunks];
  try {
    const [rows] = await pool!.query<RowDataPacket[]>(
      `SELECT c.id, c.document_id, d.name AS document_name, d.category, c.chunk_index, c.content, c.source_locator
       FROM document_chunks c JOIN documents d ON d.id = c.document_id WHERE d.status = 'ready'`,
    );
    return rows.map((row) => ({
      id: row.id,
      documentId: String(row.document_id),
      documentName: String(row.document_name),
      category: String(row.category) as DocumentCategory,
      chunkIndex: Number(row.chunk_index),
      content: String(row.content),
      sourceLocator: String(row.source_locator),
    }));
  } catch (error) {
    noteMysqlUnavailable(error);
    return [...memory.chunks];
  }
}

export async function saveMessage(conversationId: string, role: "user" | "assistant", content: string) {
  const pool = getPool();
  if (useMemory()) {
    const conversation = memory.messages.get(conversationId) ?? [];
    conversation.push({ role, content });
    memory.messages.set(conversationId, conversation);
    return;
  }
  try {
    await pool!.execute("INSERT IGNORE INTO conversations (id) VALUES (?)", [conversationId]);
    await pool!.execute("INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)", [conversationId, role, content]);
  } catch (error) {
    noteMysqlUnavailable(error);
    const conversation = memory.messages.get(conversationId) ?? [];
    conversation.push({ role, content });
    memory.messages.set(conversationId, conversation);
  }
}

export async function getConversation(conversationId: string) {
  const pool = getPool();
  if (useMemory()) return memory.messages.get(conversationId) ?? [];
  try {
    const [rows] = await pool!.query<RowDataPacket[]>(
      "SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 8",
      [conversationId],
    );
    return rows.reverse().map((row) => ({ role: String(row.role) as "user" | "assistant", content: String(row.content) }));
  } catch (error) {
    noteMysqlUnavailable(error);
    return memory.messages.get(conversationId) ?? [];
  }
}

export async function storageHealth() {
  const pool = getPool();
  if (!pool) return { mode: "memory", connected: true } as const;
  try {
    await pool.query("SELECT 1");
    return { mode: "mysql", connected: true } as const;
  } catch {
    return { mode: "memory-fallback", connected: false } as const;
  }
}
