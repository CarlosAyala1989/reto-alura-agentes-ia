import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { chunkText, extractText } from "@/lib/parser";
import { createDocument, listDocuments } from "@/lib/repository";
import { cleanFileName, getExtension } from "@/lib/validation";
import type { DocumentCategory } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ documents: await listDocuments() });
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const entry = form.get("file");
    if (!(entry instanceof File)) return NextResponse.json({ error: "Selecciona un archivo." }, { status: 400 });
    if (entry.size > config.maxUploadBytes) {
      return NextResponse.json({ error: `El archivo supera el límite de ${Math.round(config.maxUploadBytes / 1024 / 1024)} MB.` }, { status: 413 });
    }
    const extension = getExtension(entry.name);
    const category = (String(form.get("category") || "General") as DocumentCategory) || "General";
    const buffer = Buffer.from(await entry.arrayBuffer());
    const text = (await extractText(entry.name, buffer)).replace(/\u0000/g, " ").trim();
    if (text.length < 10) return NextResponse.json({ error: "No se pudo extraer suficiente texto del archivo." }, { status: 422 });
    const chunks = chunkText(text);
    if (!chunks.length) return NextResponse.json({ error: "El documento no contiene texto indexable." }, { status: 422 });
    const id = await createDocument(
      {
        id: crypto.randomUUID(),
        name: cleanFileName(entry.name),
        mimeType: entry.type || "application/octet-stream",
        extension,
        category,
        sizeBytes: entry.size,
        extractedChars: text.length,
        contentHash: createHash("sha256").update(buffer).digest("hex"),
      },
      chunks,
    );
    const documents = await listDocuments();
    return NextResponse.json({ document: documents.find((document) => document.id === id), chunks: chunks.length }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo procesar el documento.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
