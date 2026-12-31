import { readFileSync } from "node:fs";

export const site = JSON.parse(readFileSync(new URL("site.json", import.meta.url), "utf8"));

export function separar(texto) {
  const m = /^<!--([\s\S]*?)-->\s*/.exec(texto);
  const meta = {};
  if (m) for (const linha of m[1].split("\n")) { const i = linha.indexOf(":"); if (i > 0) meta[linha.slice(0, i).trim()] = linha.slice(i + 1).trim(); }
  return { meta, corpo: m ? texto.slice(m[0].length) : texto };
}

export const nomeDaPrevia = (arquivo) => `src/previas/${arquivo.replace(/\.html$/, "")}.png`;
