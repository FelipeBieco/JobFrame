// Leitura dos arquivos baixados (PDF, Word, imagem) só com o Node e o navegador do teste,
// sem pdftotext, unzip nem Python: os testes rodam igual no Windows, no macOS e no Linux.
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

/** Um arquivo de dentro de um .zip (o .docx é um .zip). */
export function lerDoZip(arquivo, nome) {
  const zip = readFileSync(arquivo);
  let fim = zip.length - 22;
  while (fim >= 0 && zip.readUInt32LE(fim) !== 0x06054b50) fim--;
  let p = zip.readUInt32LE(fim + 16);
  const total = zip.readUInt16LE(fim + 10);
  for (let i = 0; i < total; i++) {
    const metodo = zip.readUInt16LE(p + 10);
    const tamanho = zip.readUInt32LE(p + 20);
    const lenNome = zip.readUInt16LE(p + 28);
    const extra = zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
    const local = zip.readUInt32LE(p + 42);
    if (zip.toString("utf8", p + 46, p + 46 + lenNome) === nome) {
      const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const dados = zip.subarray(inicio, inicio + tamanho);
      return metodo === 8 ? inflateRawSync(dados) : dados;
    }
    p += 46 + lenNome + extra;
  }
  throw new Error(`${nome} não está em ${arquivo}`);
}

const ENTIDADES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const texto = (t) => t.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (_, e) => ENTIDADES[e] ?? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)));

/** O texto do Word, um parágrafo por linha e tabulação como \t, como o python-docx devolve. */
export function textoDoDocx(arquivo) {
  const xml = lerDoZip(arquivo, "word/document.xml").toString("utf8");
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map(([p]) =>
    [...p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:(tab|br)\b[^>]*\/>/g)].map((m) => (m[2] === "tab" ? "\t" : m[2] === "br" ? "\n" : texto(m[1]))).join(""),
  ).join("\n");
}

/**
 * Páginas, tamanho da primeira (em pontos) e o texto do PDF na ordem do arquivo, como um sistema de vagas lê.
 * Pedaços na mesma linha e colados viram uma palavra só; o resto é separado por espaço ou quebra de linha.
 */
export async function lerPdf(arquivo) {
  const pdf = await getDocument({ data: new Uint8Array(readFileSync(arquivo)), useSystemFonts: false, isEvalSupported: false, verbosity: 0 }).promise;
  const linhas = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const pagina = await pdf.getPage(n);
    const { items } = await pagina.getTextContent();
    let anterior = null;
    let linha = "";
    for (const item of items) {
      if (!item.str) { if (item.hasEOL && linha) { linhas.push(linha); linha = ""; anterior = null; } continue; }
      const [, , , altura, x, y] = item.transform;
      if (anterior && Math.abs(y - anterior.y) > Math.abs(altura) * 0.5) { linhas.push(linha); linha = ""; anterior = null; }
      // O Chrome escreve o espaço entre palavras como caractere; vão sem ele é espaçamento de letra ou de coluna.
      if (anterior) linha += x - anterior.fim > Math.abs(altura) * 0.3 ? " " : "";
      linha += item.str;
      anterior = { y, fim: x + item.width };
      if (item.hasEOL) { linhas.push(linha); linha = ""; anterior = null; }
    }
    if (linha) linhas.push(linha);
  }
  const [, , largura, altura] = (await pdf.getPage(1)).view;
  const resultado = { paginas: pdf.numPages, largura, altura, texto: linhas.join("\n").replace(/[ \u00a0]+/g, " ") };
  await pdf.destroy();
  return resultado;
}

/** Medidas de uma imagem baixada, lidas pelo navegador do próprio teste. */
export function medirImagem(page, arquivo, tipo) {
  const url = `data:image/${tipo === "jpg" ? "jpeg" : tipo};base64,${readFileSync(arquivo).toString("base64")}`;
  return page.evaluate(async (endereco) => {
    const img = new Image();
    img.src = endereco;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    // Desvio-padrão médio das três cores no sexto de cima: perto de zero quer dizer imagem em branco.
    const topo = ctx.getImageData(0, 0, c.width, Math.floor(c.height / 6)).data;
    const desvios = [0, 1, 2].map((k) => {
      let soma = 0; let quad = 0; let n = 0;
      for (let i = k; i < topo.length; i += 4) { soma += topo[i]; quad += topo[i] * topo[i]; n++; }
      const media = soma / n;
      return Math.sqrt(Math.max(0, quad / n - media * media));
    });
    const lateral = [...ctx.getImageData(Math.floor(c.width * 0.1), Math.floor(c.height * 0.5), 1, 1).data].slice(0, 3);
    return { w: c.width, h: c.height, desvio: (desvios[0] + desvios[1] + desvios[2]) / 3, lateral };
  }, url);
}
