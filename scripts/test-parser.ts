import assert from "node:assert/strict";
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

  console.log(`Parser OK: ${fixtures.length} formatos de texto extraídos y fragmentados.`);
}

void main();
