import fs from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.NEXO_URL ?? "http://localhost:3000";
const directory = path.resolve("data/knowledge-base");
const categories = {
  "00-indice-general.md": "General",
  "01-politicas-rh.docx": "Recursos Humanos",
  "02-politica-gastos.xlsx": "Finanzas",
  "03-operaciones-incidentes.pdf": "Operaciones",
  "04-roadmap-estrategico.pptx": "Estrategia",
  "05-privacidad-y-terminos.html": "Legal y Compliance",
  "06-planes-y-precios.csv": "Marketing y Comercial",
  "07-datos-y-api.json": "Datos y Sistemas",
  "08-investigacion-mercado.md": "Investigación y Desarrollo",
  "09-calidad-y-auditoria.md": "Calidad",
  "10-comunicacion-interna.md": "Comunicación Interna",
};
const mimeTypes = {
  ".md": "text/markdown",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".pdf": "application/pdf",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".html": "text/html",
  ".csv": "text/csv",
  ".json": "application/json",
};

const files = Object.keys(categories);
for (const fileName of files) {
  const buffer = await fs.readFile(path.join(directory, fileName));
  const extension = path.extname(fileName);
  const body = new FormData();
  body.append("category", categories[fileName]);
  body.append("file", new Blob([buffer], { type: mimeTypes[extension] ?? "application/octet-stream" }), fileName);
  const response = await fetch(`${baseUrl}/api/documents`, { method: "POST", body });
  const result = await response.json();
  if (!response.ok) throw new Error(`${fileName}: ${result.error ?? response.statusText}`);
  console.log(`${fileName}: ${result.chunks} fragmentos indexados`);
}
console.log(`Base cargada en ${baseUrl}.`);
