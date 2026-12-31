// Gera assets/acessibilidade/: acessibilidade.js (um arquivo só, sem React), o CSS e as fontes.
// Rode depois de mudar qualquer coisa nesta pasta: npm run acessibilidade
import { build } from "esbuild";
import { cp, mkdir, rm, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const aqui = fileURLToPath(new URL(".", import.meta.url));
const destino = fileURLToPath(new URL("../../assets/acessibilidade/", import.meta.url));

await rm(destino, { recursive: true, force: true });
await mkdir(destino, { recursive: true });
await build({
  entryPoints: [`${aqui}entrada.js`],
  outfile: `${destino}acessibilidade.js`,
  bundle: true,
  format: "iife",
  target: ["es2020", "safari14"],
  minify: process.env.SEM_MINIFICAR ? false : true,
  legalComments: "none",
  banner: { js: "/* Menu de acessibilidade universal (dezembro de 2026), versão em JavaScript puro para o JobFrame. Gerado por ferramentas/acessibilidade/construir.mjs — não edite à mão. Ícones: Lucide (ISC). */" },
});
await cp(`${aqui}origem/acessibilidade.css`, `${destino}acessibilidade.css`);
await cp(`${aqui}origem/fontes`, `${destino}fontes`, { recursive: true });
const kb = (await stat(`${destino}acessibilidade.js`)).size / 1024;
console.log(`assets/acessibilidade/acessibilidade.js: ${kb.toFixed(1)} KB`);
