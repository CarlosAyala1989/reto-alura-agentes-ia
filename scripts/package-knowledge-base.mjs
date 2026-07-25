import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";

const directory = path.resolve("data/knowledge-base");
const destination = path.resolve("data/nexo-base-conocimiento.zip");
const zip = new JSZip();
for (const fileName of (await fs.readdir(directory)).filter((name) => !name.endsWith(".zip")).sort()) {
  zip.file(`nexo-base-conocimiento/${fileName}`, await fs.readFile(path.join(directory, fileName)));
}
await fs.writeFile(destination, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
console.log(`Paquete creado: ${destination}`);
