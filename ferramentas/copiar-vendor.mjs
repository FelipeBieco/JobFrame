// Sem CDN: o site funciona igual no GitHub Pages e offline.
import { copyFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const raiz = fileURLToPath(new URL("..", import.meta.url));
mkdirSync(`${raiz}assets/vendor`, { recursive: true });
copyFileSync(`${raiz}node_modules/html2canvas/dist/html2canvas.min.js`, `${raiz}assets/vendor/html2canvas.min.js`);
copyFileSync(`${raiz}node_modules/html2canvas/LICENSE`, `${raiz}assets/vendor/html2canvas.LICENSE`);
console.log("assets/vendor/html2canvas.min.js copiado");
