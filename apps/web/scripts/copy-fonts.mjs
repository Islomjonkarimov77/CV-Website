// PDF shriftlarini @cv/templates paketidan public/fonts ga ko'chiradi (brauzerdagi ko'rinish uchun).
import { cpSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "../../../packages/templates/fonts");
const dest = join(here, "../public/fonts");
mkdirSync(dest, { recursive: true });
for (const f of readdirSync(src)) if (f.endsWith(".ttf")) cpSync(join(src, f), join(dest, f));
console.log(`fonts -> ${dest}`);

// pdf.js worker (ko'rinishni chizish uchun), versiyasi o'rnatilgan pdfjs-dist bilan bir xil
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const worker = require.resolve("pdfjs-dist/build/pdf.worker.min.mjs");
cpSync(worker, join(here, "../public/pdf.worker.min.mjs"));
