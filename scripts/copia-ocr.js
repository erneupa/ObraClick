// Copia a public/ocr el lector de tiques, para que funcione sin depender de otra web.
const fs = require("fs");
const path = require("path");
const raiz = path.join(__dirname, "..");
const destino = path.join(raiz, "public", "ocr");
fs.mkdirSync(destino, { recursive: true });
const m = (...p) => path.join(raiz, "node_modules", ...p);
const nucleo = m("tesseract.js-core");
const archivos = [
  m("tesseract.js", "dist", "worker.min.js"),
  ...fs.readdirSync(nucleo).filter((f) => /lstm\.wasm\.js$/.test(f)).map((f) => path.join(nucleo, f)),
  m("@tesseract.js-data", "spa", "4.0.0_best_int", "spa.traineddata.gz"),
];
for (const a of archivos) fs.copyFileSync(a, path.join(destino, path.basename(a)));
console.log(`Lector de tiques: ${archivos.length} archivos copiados a public/ocr`);
