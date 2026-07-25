import { SUPPORTED_EXTENSIONS } from "./parser";

export function getExtension(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!SUPPORTED_EXTENSIONS.includes(extension as (typeof SUPPORTED_EXTENSIONS)[number])) {
    throw new Error(`Formato no soportado. Usa: ${SUPPORTED_EXTENSIONS.map((item) => `.${item}`).join(", ")}.`);
  }
  return extension;
}

export function cleanFileName(fileName: string) {
  return fileName.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim().slice(0, 255) || "documento";
}
