export type DocumentCategory =
  | "Recursos Humanos"
  | "Finanzas"
  | "Operaciones"
  | "Legal y Compliance"
  | "Estrategia"
  | "Investigación y Desarrollo"
  | "Marketing y Comercial"
  | "Datos y Sistemas"
  | "Calidad"
  | "Comunicación Interna"
  | "General";

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  "Recursos Humanos",
  "Finanzas",
  "Operaciones",
  "Legal y Compliance",
  "Estrategia",
  "Investigación y Desarrollo",
  "Marketing y Comercial",
  "Datos y Sistemas",
  "Calidad",
  "Comunicación Interna",
  "General",
];

export type DocumentRecord = {
  id: string;
  name: string;
  mimeType: string;
  extension: string;
  category: DocumentCategory;
  sizeBytes: number;
  extractedChars: number;
  status: "processing" | "ready" | "error";
  errorMessage?: string | null;
  createdAt: string;
};

export type ChunkRecord = {
  id: number | string;
  documentId: string;
  documentName: string;
  category: DocumentCategory;
  chunkIndex: number;
  content: string;
  sourceLocator: string;
};

export type ChatSource = {
  documentId: string;
  documentName: string;
  category: DocumentCategory;
  locator: string;
  excerpt: string;
  score?: number;
  /** Internal context sent to the model; removed before returning JSON to the browser. */
  context?: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  sources?: ChatSource[];
};
