// Servidor local para ver o site e rodar os testes: npm run servir (porta 8766, ou PORTA=...).
// Só o Node, sem Python nem pacote extra, para funcionar igual no Windows, no macOS e no Linux.
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const porta = Number(process.env.PORTA) || 8766;
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8",
  ".pdf": "application/pdf", ".map": "application/json; charset=utf-8",
};

function arquivoDe(url) {
  let caminho = decodeURIComponent(new URL(url, "http://local").pathname);
  if (caminho.endsWith("/")) caminho += "index.html";
  const completo = normalize(join(raiz, caminho));
  // Nada fora da pasta do projeto, mesmo com "../" no endereço.
  if (!completo.startsWith(normalize(raiz).replace(/[\\/]$/, "") + sep) && completo !== normalize(raiz)) return null;
  try {
    const info = statSync(completo);
    return info.isDirectory() ? arquivoDe(caminho + "/") : completo;
  } catch {
    return null;
  }
}

createServer((pedido, resposta) => {
  const arquivo = arquivoDe(pedido.url);
  // Como no GitHub Pages: endereço que não existe recebe a 404.html, com o código 404.
  const servir = arquivo || join(raiz, "404.html");
  resposta.writeHead(arquivo ? 200 : 404, { "Content-Type": TIPOS[extname(servir).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
  if (pedido.method === "HEAD") return resposta.end();
  createReadStream(servir).on("error", () => resposta.end()).pipe(resposta);
}).listen(porta, () => {
  console.log(`JobFrame em http://localhost:${porta}/ (Ctrl + C para parar)`);
});
