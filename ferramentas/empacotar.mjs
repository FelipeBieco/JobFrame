// Gera ../revisaoNN-jobframe.zip só com o Node (sem o programa zip), para funcionar também no Windows.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const raiz = fileURLToPath(new URL("..", import.meta.url));
// O número do pacote é o da última revisão do PROGRESSO.md, para bater com a etiqueta (tag) no Git.
const revisoes = [...readFileSync(join(raiz, "PROGRESSO.md"), "utf8").matchAll(/^\| (\d+) \| \d{2}\/\d{2}\/\d{4} \|/gm)].map((m) => +m[1]);
const numero = String(Math.max(...revisoes)).padStart(2, "0");
const saida = join(raiz, "..", `revisao${numero}-jobframe.zip`);
const FORA = new Set(["node_modules", "test-results", "playwright-report", ".DS_Store", ".git"]);

function listar(pasta) {
  return readdirSync(pasta, { withFileTypes: true }).filter((e) => !FORA.has(e.name)).flatMap((e) => {
    const caminho = join(pasta, e.name);
    return e.isDirectory() ? listar(caminho) : [caminho];
  });
}

const TABELA = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(dados) {
  let c = 0xffffffff;
  for (const b of dados) c = TABELA[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function dataDos(d) {
  return {
    hora: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    dia: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

const partes = [];
const central = [];
let posicao = 0;
for (const arquivo of listar(raiz).sort()) {
  const nome = Buffer.from(relative(raiz, arquivo).split(sep).join("/"), "utf8");
  const dados = readFileSync(arquivo);
  const comprimido = deflateRawSync(dados, { level: 9 });
  const usar = comprimido.length < dados.length ? comprimido : dados;
  const metodo = usar === dados ? 0 : 8;
  const crc = crc32(dados);
  const { hora, dia } = dataDos(statSync(arquivo).mtime);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(metodo, 8);
  local.writeUInt16LE(hora, 10); local.writeUInt16LE(dia, 12); local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(usar.length, 18); local.writeUInt32LE(dados.length, 22); local.writeUInt16LE(nome.length, 26); local.writeUInt16LE(0, 28);
  const cabeca = Buffer.alloc(46);
  cabeca.writeUInt32LE(0x02014b50, 0); cabeca.writeUInt16LE(20, 4); cabeca.writeUInt16LE(20, 6); cabeca.writeUInt16LE(0x0800, 8); cabeca.writeUInt16LE(metodo, 10);
  cabeca.writeUInt16LE(hora, 12); cabeca.writeUInt16LE(dia, 14); cabeca.writeUInt32LE(crc, 16);
  cabeca.writeUInt32LE(usar.length, 20); cabeca.writeUInt32LE(dados.length, 24); cabeca.writeUInt16LE(nome.length, 28);
  cabeca.writeUInt32LE(posicao, 42);
  partes.push(local, nome, usar);
  central.push(cabeca, nome);
  posicao += local.length + nome.length + usar.length;
}
const tamanhoCentral = central.reduce((t, b) => t + b.length, 0);
const fim = Buffer.alloc(22);
fim.writeUInt32LE(0x06054b50, 0); fim.writeUInt16LE(central.length / 2, 8); fim.writeUInt16LE(central.length / 2, 10);
fim.writeUInt32LE(tamanhoCentral, 12); fim.writeUInt32LE(posicao, 16);
writeFileSync(saida, Buffer.concat([...partes, ...central, fim]));
console.log(`Pacote: ${saida} (${central.length / 2} arquivos)`);
