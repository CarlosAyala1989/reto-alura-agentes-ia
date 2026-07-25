import { extname } from "node:path";
import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import * as XLSX from "xlsx";

export const SUPPORTED_EXTENSIONS = ["pdf", "docx", "xlsx", "xls", "pptx", "md", "markdown", "csv", "json", "html", "htm"] as const;
export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];

const decodeXml = (value: string) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");

const stripHtml = (value: string) =>
  value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p\s*>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+\n/g, "\n")
    .replace(/\n\s+/g, "\n")
    .trim();

async function extractPowerPoint(buffer: Buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const parser = new XMLParser({ ignoreAttributes: false });
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));
  const slides: string[] = [];
  for (const slideName of slideNames) {
    const xml = await zip.files[slideName].async("text");
    // Parsing validates malformed XML and the regex preserves PowerPoint text order.
    parser.parse(xml);
    const texts = [...xml.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map((match) => decodeXml(match[1]));
    if (texts.length) slides.push(`Diapositiva ${slides.length + 1}\n${texts.join(" ")}`);
  }
  return slides.join("\n\n");
}

export async function extractText(fileName: string, buffer: Buffer) {
  const extension = extname(fileName).slice(1).toLowerCase() as SupportedExtension;
  if (!SUPPORTED_EXTENSIONS.includes(extension)) throw new Error(`Formato no soportado: .${extension || "desconocido"}`);

  switch (extension) {
    case "pdf": {
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        return result.text;
      } finally {
        await parser.destroy();
      }
    }
    case "docx": {
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }
    case "xlsx":
    case "xls": {
      const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
      return workbook.SheetNames.map((sheetName) => {
        const sheet = workbook.Sheets[sheetName];
        return `Hoja: ${sheetName}\n${XLSX.utils.sheet_to_csv(sheet)}`;
      }).join("\n\n");
    }
    case "pptx":
      return extractPowerPoint(buffer);
    case "json": {
      const parsed = JSON.parse(buffer.toString("utf8"));
      return JSON.stringify(parsed, null, 2);
    }
    case "html":
    case "htm":
      return stripHtml(buffer.toString("utf8"));
    case "csv":
    case "md":
    case "markdown":
      return buffer.toString("utf8");
    default:
      throw new Error(`Formato no soportado: .${extension}`);
  }
}

export function chunkText(text: string, maxCharacters = 1400, overlap = 180) {
  const normalized = text.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (!normalized) return [];
  const paragraphs = normalized.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const chunks: Array<{ content: string; sourceLocator: string }> = [];
  let current = "";
  let section = "Documento";
  let currentSection = "Documento";
  for (const paragraph of paragraphs) {
    const heading = paragraph.match(/^(?:#{1,6}|Hoja:|Diapositiva\s+\d+)/i);
    if (heading && current) {
      chunks.push({ content: current, sourceLocator: currentSection });
      current = "";
    }
    if (heading) {
      section = paragraph.slice(0, 100).replace(/\n/g, " ");
      currentSection = section;
    }
    if ((current + "\n\n" + paragraph).trim().length <= maxCharacters) {
      current = current ? `${current}\n\n${paragraph}` : paragraph;
      continue;
    }
    if (current) chunks.push({ content: current, sourceLocator: currentSection });
    const tail = current.slice(Math.max(0, current.length - overlap));
    current = `${tail}\n\n${paragraph}`.trim();
    while (current.length > maxCharacters) {
      chunks.push({ content: current.slice(0, maxCharacters).trim(), sourceLocator: currentSection });
      current = current.slice(maxCharacters - overlap).trim();
    }
  }
  if (current) chunks.push({ content: current, sourceLocator: currentSection });
  return chunks;
}
