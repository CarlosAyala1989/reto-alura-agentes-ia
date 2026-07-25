declare module "pdf-parse" {
  type PdfResult = { text: string; numpages?: number };
  const pdfParse: (data: Buffer) => Promise<PdfResult>;
  export default pdfParse;
}
