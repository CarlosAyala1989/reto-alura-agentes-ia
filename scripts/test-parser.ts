import assert from "node:assert/strict";
import JSZip from "jszip";
import * as XLSX from "xlsx";
import { chunkText, extractText } from "../lib/parser";

const fixtures = [
  ["guia.md", "# Política\n\nLa organización tiene 20 días de vacaciones."],
  ["faq.csv", "pregunta,respuesta\n¿Cómo solicito soporte?,Abre un ticket."],
  ["config.json", '{"area":"finanzas","limite":500}'],
  ["politica.html", "<h1>Privacidad</h1><p>Protegemos los datos de los colaboradores.</p>"],
] as const;

async function main() {
  for (const [name, content] of fixtures) {
    const extracted = await extractText(name, Buffer.from(content));
    assert.ok(extracted.length > 10, `${name} no produjo texto`);
    assert.ok(chunkText(extracted).length > 0, `${name} no produjo fragmentos`);
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([["pregunta", "respuesta"], ["¿Cómo pido soporte?", "Abre un ticket."]]), "FAQ");
  const xlsxBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
  const xlsxText = await extractText("faq.xlsx", xlsxBuffer);
  assert.match(xlsxText, /Abre un ticket/);

  const pptxZip = new JSZip();
  pptxZip.file("ppt/slides/slide1.xml", "<p:sld xmlns:p=\"urn:p\" xmlns:a=\"urn:a\"><a:t>Roadmap 2026</a:t></p:sld>");
  const pptxBuffer = await pptxZip.generateAsync({ type: "nodebuffer" });
  const pptxText = await extractText("roadmap.pptx", pptxBuffer);
  assert.match(pptxText, /Roadmap 2026/);

  console.log(`Parser OK: ${fixtures.length + 2} formatos extraídos y fragmentados.`);
}

void main();
