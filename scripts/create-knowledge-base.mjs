import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import PDFDocument from "pdfkit";
import * as XLSX from "xlsx";

const outputDir = path.resolve("data/knowledge-base");
await fs.mkdir(outputDir, { recursive: true });

const xmlEscape = (value) => String(value)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&apos;");

async function writeZip(fileName, files) {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(files)) zip.file(name, content);
  await fs.writeFile(path.join(outputDir, fileName), await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

async function createDocx() {
  const paragraphs = [
    "NEXO DIGITAL · POLITICAS DE RECURSOS HUMANOS",
    "Version vigente: 1 de julio de 2026 · Responsable: Equipo de Personas",
    "",
    "1. Onboarding",
    "Toda persona nueva recibe acceso al portal de personas, una sesión de seguridad y una reunión con su líder durante la primera semana. El checklist de onboarding debe completarse dentro de los primeros 10 días hábiles.",
    "",
    "2. Vacaciones y permisos",
    "Cada colaborador de tiempo completo tiene derecho a 20 días hábiles de vacaciones por año calendario. La solicitud se registra en el portal de personas con al menos 10 días hábiles de anticipación y el líder responde en un máximo de 3 días hábiles.",
    "Los permisos por enfermedad se informan a la persona líder antes del inicio de la jornada cuando sea posible. Las licencias legales se tramitan con Personas y deben acompañarse de la documentación correspondiente.",
    "",
    "3. Trabajo hibrido",
    "La modalidad estándar permite hasta 3 días remotos por semana, coordinados con el equipo. Las reuniones con clientes y el onboarding deben realizarse desde un espacio privado y con audífonos.",
    "",
    "4. Beneficios",
    "Nexo ofrece seguro médico complementario, presupuesto anual de capacitación de 600 USD y un día libre por cumpleaños. El presupuesto de capacitación requiere aprobación del líder y de Personas.",
    "",
    "5. Conducta y canales",
    "No se tolera acoso, discriminación ni represalias. Las inquietudes se reportan a personas@nexo.example o de forma confidencial a compliance@nexo.example. Una exposición de credenciales se informa a security@nexo.example dentro de la primera hora.",
  ];
  const body = paragraphs.map((paragraph) => `<w:p><w:r><w:t xml:space="preserve">${xmlEscape(paragraph)}</w:t></w:r></w:p>`).join("");
  await writeZip("01-politicas-rh.docx", {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    "word/document.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>`,
  });
}

async function createXlsx() {
  const rows = [
    ["POLITICA DE GASTOS · VIGENTE 01/07/2026"],
    ["Categoria", "Limite por evento USD", "Aprobador", "Plazo de rendicion", "Comprobante", "Canal"],
    ["Alimentacion en viaje", 70, "Lider directo", "15 dias calendario", "Boleta o factura", "Portal de gastos"],
    ["Transporte local", 45, "Lider directo", "15 dias calendario", "Recibo o factura", "Portal de gastos"],
    ["Hospedaje", 180, "Lider + Finanzas", "15 dias calendario", "Factura a nombre de Nexo", "Portal de gastos"],
    ["Cena con cliente", 250, "Lider + Comercial", "10 dias calendario", "Factura y lista de asistentes", "Portal de gastos"],
    ["Equipo ergonomico", 300, "Lider + Personas", "30 dias calendario", "Factura", "Portal de gastos"],
    ["Capacitacion", 600, "Lider + Personas", "Antes de comprar", "Cotizacion y constancia", "Solicitud de capacitacion"],
    ["Software profesional", 1200, "Lider + Finanzas", "Antes de contratar", "Orden y factura", "Compras"],
    [],
    ["Regla", "Los gastos se presentan dentro del plazo indicado. Finanzas procesa solicitudes completas cada viernes antes de las 15:00 PET."],
    ["Excepcion", "Un gasto fuera de limite requiere justificacion y aprobacion previa de Finanzas. No se reembolsa alcohol ni multas personales."],
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "Politica de gastos");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ["Centro de costo", "Responsable", "Ejemplo"],
    ["CC-100", "Personas", "Capacitacion y bienestar"],
    ["CC-200", "Comercial", "Viajes y clientes"],
    ["CC-300", "Ingenieria", "Software y equipos"],
  ]), "Centros de costo");
  await fs.writeFile(path.join(outputDir, "02-politica-gastos.xlsx"), XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }));
}

async function createPdf() {
  const text = `NEXO DIGITAL - OPERACIONES E INCIDENTES
Version vigente: 1 de julio de 2026

OBJETIVO
Este procedimiento define como detectar, clasificar, comunicar y resolver incidentes
que afecten a NexoFlow o a la informacion de clientes.

SEVERIDAD Y SLA
P1 Critico: servicio caido, perdida de datos o acceso no autorizado. Respuesta 15 min,
actualizacion cada 30 min y objetivo de restauracion de 4 horas. Soporte 24/7 para Enterprise.
P2 Alto: funcion principal degradada sin alternativa razonable. Respuesta 1 hora,
actualizacion cada 2 horas y objetivo de restauracion de 1 dia habil.
P3 Medio: impacto limitado con alternativa. Respuesta 1 dia habil y correccion priorizada.
P4 Bajo: consulta o defecto menor. Respuesta en 3 dias habiles.

PROCEDIMIENTO
1. Quien detecta el problema abre un ticket con hora, impacto, evidencia y cliente afectado.
2. La persona de guardia clasifica la severidad y publica el incidente en #incident-response.
3. Seguridad participa inmediatamente si hay credenciales, datos personales o acceso indebido.
4. El lider de incidente define mitigacion, responsable tecnico y proxima actualizacion.
5. Al cerrar, Soporte comunica la resolucion y se programa una revision posterior en 5 dias habiles.

ESCALAMIENTO
Exposicion de credenciales: informar a security@nexo.example y al lider dentro de la primera hora.
No borrar evidencias ni investigar por cuenta propia. Finanzas participa si existe impacto de cobro.

CONTINUIDAD
Los respaldos se verifican semanalmente y se realiza un simulacro de recuperacion cada trimestre.
El objetivo de recuperacion es RTO 4 horas y RPO 1 hora para el servicio Enterprise.`;
  await new Promise((resolve, reject) => {
    const document = new PDFDocument({ size: "LETTER", margin: 50 });
    const chunks = [];
    document.on("data", (chunk) => chunks.push(chunk));
    document.on("end", async () => {
      try {
        await fs.writeFile(path.join(outputDir, "03-operaciones-incidentes.pdf"), Buffer.concat(chunks));
        resolve();
      } catch (error) {
        reject(error);
      }
    });
    document.fontSize(10).font("Helvetica").text(text, { lineGap: 4 });
    document.end();
  });
}

async function createPptx() {
  const slideTexts = [
    "NEXO DIGITAL · ROADMAP ESTRATEGICO 2026",
    "Vision: ser la capa de conocimiento confiable para equipos de servicio en Latinoamerica.",
    "OBJETIVO ANUAL: duplicar la activacion de equipos y alcanzar 110% de retencion neta de ingresos.",
    "Q3 2026 · Confiabilidad: citas de fuente, permisos por documento, exportacion de auditoria y soporte multilingue.",
    "Q4 2026 · Escala: aprobacion humana para sectores regulados, SSO Enterprise y disponibilidad 99.95%.",
    "KPI: activacion en 7 dias 60%; respuestas con evidencia 90%; tiempo de resolucion -25%; NPS +10 puntos.",
    "RIESGOS: calidad de documentos, costos de inferencia, privacidad y adopcion. Mitigaciones: validacion, limites, retencion y onboarding guiado.",
  ];
  const textXml = slideTexts.map((text) => `<a:p><a:r><a:rPr lang="es-PE" sz="1800"/><a:t>${xmlEscape(text)}</a:t></a:r><a:endParaRPr lang="es-PE"/></a:p>`).join("");
  await writeZip("04-roadmap-estrategico.pptx", {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>`,
    "ppt/presentation.xml": `<?xml version="1.0" encoding="UTF-8"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst/><p:sldIdLst><p:sldId id="256" r:id="rId2" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/></p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    "ppt/_rels/presentation.xml.rels": `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/></Relationships>`,
    "ppt/slides/slide1.xml": `<?xml version="1.0" encoding="UTF-8"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/><p:sp><p:nvSpPr><p:cNvPr id="2" name="Roadmap"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>${textXml}</p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`,
  });
}

await createDocx();
await createXlsx();
await createPdf();
await createPptx();
console.log("Base de conocimiento binaria generada en data/knowledge-base.");
