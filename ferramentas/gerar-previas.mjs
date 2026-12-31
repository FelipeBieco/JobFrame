import { chromium } from "playwright";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { separar, nomeDaPrevia } from "./ler-pagina.mjs";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const pasta = join(raiz, "ferramentas/paginas");
const fonte = (arquivo) => `url(data:font/woff2;base64,${readFileSync(join(raiz, "node_modules/@fontsource", arquivo)).toString("base64")})`;
const logo = `data:image/png;base64,${readFileSync(join(raiz, "src/logo-128.png")).toString("base64")}`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// As letras vão dentro da página para a imagem sair igual sem internet.
const estilo = `
@font-face { font-family: Bodoni; src: ${fonte("libre-bodoni/files/libre-bodoni-latin-400-normal.woff2")}; }
@font-face { font-family: Bodoni; font-style: italic; src: ${fonte("libre-bodoni/files/libre-bodoni-latin-400-italic.woff2")}; }
@font-face { font-family: Jost; font-weight: 300; src: ${fonte("jost/files/jost-latin-300-normal.woff2")}; }
@font-face { font-family: Jost; font-weight: 400; src: ${fonte("jost/files/jost-latin-400-normal.woff2")}; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; background: #101A2F; color: #F4EFE8; font-family: Jost, sans-serif; position: relative; }
.moldura { position: absolute; inset: 28px; border: 1px solid #3A4B6E; }
.marca { position: absolute; left: 76px; top: 70px; display: flex; align-items: center; gap: 18px; font: 34px Bodoni, serif; letter-spacing: .04em; }
.marca img { width: 64px; height: 64px; }
h1 { position: absolute; left: 76px; top: 190px; width: 640px; font: 400 66px/1.06 Bodoni, serif; letter-spacing: -.01em; }
h1 em { color: #DCC6A4; }
p { position: absolute; left: 76px; bottom: 76px; width: 620px; font: 300 26px/1.4 Jost, sans-serif; color: #C9CEDA; }
.folha { position: absolute; right: 92px; top: 92px; width: 300px; height: 424px; background: #FFFDF9; transform: rotate(4deg); box-shadow: 0 30px 60px rgba(0,0,0,.45); padding: 38px 34px; }
.folha b { display: block; height: 22px; width: 70%; background: #1A2947; margin-bottom: 14px; }
.folha i { display: block; height: 10px; background: #DDD3C3; margin-bottom: 12px; }
.folha i.ouro { background: #BE9261; width: 40%; height: 8px; margin: 26px 0 16px; }
`;
const folha = `<div class="folha" aria-hidden="true"><b></b><i style="width:55%"></i><i class="ouro"></i><i></i><i style="width:88%"></i><i style="width:76%"></i><i class="ouro"></i><i></i><i style="width:82%"></i><i style="width:64%"></i></div>`;

const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
mkdirSync(join(raiz, "src/previas"), { recursive: true });
for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith(".html") && !f.startsWith("_"))) {
  const { meta } = separar(readFileSync(join(pasta, arquivo), "utf8"));
  if (!meta.previa) continue;
  const titulo = esc(meta.previa).replace(/\*(.+?)\*/g, "<em>$1</em>");
  await pagina.setContent(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>${estilo}</style></head><body>
    <div class="moldura"></div>
    <div class="marca"><img src="${logo}" alt="">JobFrame</div>
    <h1>${titulo}</h1>
    <p>Currículos sem custo, sem cadastro e sem enviar seus dados.</p>
    ${folha}
  </body></html>`);
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.screenshot({ path: join(raiz, nomeDaPrevia(arquivo)) });
  console.log(`${nomeDaPrevia(arquivo)} gerada`);
}
await navegador.close();
