import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chunkText, extractText } from "../lib/parser.ts";

const directory = path.resolve("data/knowledge-base");
const files = [
  "00-indice-general.md",
  "01-politicas-rh.docx",
  "02-politica-gastos.xlsx",
  "03-operaciones-incidentes.pdf",
  "04-roadmap-estrategico.pptx",
  "05-privacidad-y-terminos.html",
  "06-planes-y-precios.csv",
  "07-datos-y-api.json",
  "08-investigacion-mercado.md",
  "09-calidad-y-auditoria.md",
  "10-comunicacion-interna.md",
];

for (const fileName of files) {
  const text = await extractText(fileName, await fs.readFile(path.join(directory, fileName)));
  assert.ok(text.length > 80, `${fileName} produjo muy poco texto`);
  assert.ok(chunkText(text).length > 0, `${fileName} no produjo fragmentos`);
  console.log(`${fileName}: ${text.length} caracteres, ${chunkText(text).length} fragmentos`);
}

console.log(`Base de conocimiento OK: ${files.length} archivos procesables.`);
