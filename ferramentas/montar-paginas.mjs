import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { separar, site, nomeDaPrevia } from "./ler-pagina.mjs";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const pasta = join(raiz, "ferramentas/paginas");

const NAV = [
  ["criar", "form.html", "Criar currículo"],
  ["curriculos", "curriculos.html", "Meus currículos"],
  ["dicas", "dicas.html", "Dicas"],
  ["sobre", "sobre.html", "Sobre"],
  ["privacidade", "privacidade.html", "Privacidade"],
];

const ICONE_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

// A 404 do GitHub Pages aparece em qualquer endereço (ex.: /jobframe/a/b/), então os caminhos relativos
// precisam partir da raiz do site. Em github.io de projeto, a raiz é /<repositório>/.
// Com <base>, um link "#conteudo" iria para a raiz; o clique é tratado aqui para continuar na página.
const BASE_RAIZ = `  <script>(function(){var p=location.pathname.split('/');var b=/\\.github\\.io$/.test(location.hostname)&&p.length>2?'/'+p[1]+'/':'/';document.write('<base href="'+b+'">');document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;var t=document.getElementById(a.getAttribute('href').slice(1));if(t){e.preventDefault();t.scrollIntoView();t.focus();}});})()</script>
`;

// %%MODELOS%% e %%MODELOS_EXTENSO%% nas páginas viram o total de modelos registrados no motor.
const TOTAL_MODELOS = (readFileSync(join(raiz, "assets/js/modelos.js"), "utf8").match(/registrar\(\{\s*id: '/g) || []).length;
const EXTENSO = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove", "vinte", "vinte e um", "vinte e dois", "vinte e três", "vinte e quatro", "vinte e cinco", "vinte e seis", "vinte e sete", "vinte e oito", "vinte e nove", "trinta", "trinta e um", "trinta e dois", "trinta e três", "trinta e quatro", "trinta e cinco"];

function ler(arquivo) {
  const { meta, corpo: bruto } = separar(readFileSync(join(pasta, arquivo), "utf8"));
  const corpo = bruto
    .replaceAll("%%MODELOS%%", String(TOTAL_MODELOS)).replaceAll("%%MODELOS_EXTENSO%%", (EXTENSO[TOTAL_MODELOS] || String(TOTAL_MODELOS)).replace(/^./, (c) => c.toUpperCase()));
  return { meta, corpo };
}

const BOTAO_A11Y = `<button type="button" class="jf-a11y-topo" data-abrir-acessibilidade aria-haspopup="dialog" aria-expanded="false" aria-label="Acessibilidade" title="Configurações de Acessibilidade (Alt + A)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="12" fill="currentColor" stroke="none"/><circle class="jf-a11y-cabeca" cx="12" cy="6.4" r="1.65" stroke="none"/><g class="jf-a11y-figura"><path d="M6.6 9.4c1.9.45 3.6.65 5.4.65s3.5-.2 5.4-.65"/><path d="M12 10.05v3.7"/><path d="M9.5 18.1 12 13.75l2.5 4.35"/></g></svg></button>`;

function topo(ativo) {
  const itens = NAV.map(([id, href, nome]) => `<li><a href="${href}"${id === ativo ? ' aria-current="page"' : ""}>${nome}</a></li>`).join("\n          ");
  return `<header class="jf-topo">
    <div class="jf-topo-dentro">
      <a class="jf-marca" href="index.html"><img class="jf-logo" src="src/logo-128.png" alt="" width="44" height="44"><span>JobFrame</span><span class="jf-visualmente-oculto">, página inicial</span></a>
      <nav class="jf-nav" aria-label="Principal">
        <ul id="menu-principal">
          ${itens}
        </ul>
        <button type="button" class="jf-icone-botao jf-menu-botao" id="mobile-menu-toggle" aria-controls="menu-principal" aria-expanded="false" aria-label="Abrir menu">${ICONE_MENU}</button>
      </nav>
      <div class="jf-topo-acoes">
        ${ativo === "inicio" ? "" : BOTAO_A11Y}
      </div>
    </div>
  </header>`;
}

// No editor (navInferior: nao) fica a barra própria dele: voltar · prévia · próxima.
const IC = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const NAV_INFERIOR = [
  ["inicio", "index.html", "Início", IC('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>')],
  ["curriculos", "curriculos.html", "Currículos", IC('<rect x="7" y="3" width="13" height="16" rx="1"/><path d="M4 7v13a1 1 0 0 0 1 1h11"/>')],
  ["criar", "form.html", "Criar", IC('<path d="M12 5v14M5 12h14"/>')],
  ["dicas", "dicas.html", "Dicas", IC('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2.2h5c.1-1 .5-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>')],
];
const MENU_COMPLETO = [
  ["inicio", "index.html", "Início"],
  ["criar", "form.html", "Criar currículo"],
  ["curriculos", "curriculos.html", "Meus currículos"],
  ["carta", "carta.html", "Carta de apresentação"],
  ["dicas", "dicas.html", "Dicas"],
  ["sobre", "sobre.html", "Sobre"],
  ["apoie", "apoie.html", "Apoie"],
  ["privacidade", "privacidade.html", "Privacidade"],
];
function navInferior(ativo) {
  const naBarra = NAV_INFERIOR.some(([id]) => id === ativo);
  const item = ([id, href, nome, ic]) => `<li${id === "criar" ? ' class="jf-nav-inferior-principal"' : ""}><a href="${href}"${id === ativo ? ' aria-current="page"' : ""}>${ic}<span>${nome}</span></a></li>`;
  return `<nav class="jf-nav-inferior" aria-label="Navegação do celular">
    <ul>
      ${NAV_INFERIOR.map(item).join("\n      ")}
      <li><button type="button" class="jf-nav-inferior-menu${naBarra ? "" : " jf-atual"}" aria-haspopup="dialog" aria-controls="jf-menu-completo" aria-expanded="false">${IC('<path d="M4 7h16M4 12h16M4 17h16"/>')}<span>Menu</span></button></li>
    </ul>
  </nav>
  <dialog class="jf-menu-completo" id="jf-menu-completo" aria-labelledby="jf-menu-completo-titulo">
    <div class="jf-menu-completo-dentro">
    <div class="jf-menu-completo-cabeca">
      <h2 id="jf-menu-completo-titulo">Menu</h2>
      <button type="button" class="jf-icone-botao" data-fechar-menu aria-label="Fechar menu">${IC('<path d="M6 6l12 12M18 6 6 18"/>')}</button>
    </div>
    <nav aria-label="Todas as páginas">
      <ul class="jf-menu-completo-paginas">
        ${MENU_COMPLETO.map(([id, href, nome]) => `<li><a href="${href}"${id === ativo ? ' aria-current="page"' : ""}>${nome}</a></li>`).join("\n        ")}
      </ul>
    </nav>
    <div class="jf-menu-completo-extras">
      <a class="jf-pilula" href="mailto:fg.bieco@gmail.com">${IC('<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>')}fg.bieco@gmail.com</a>
      <button type="button" class="jf-pilula" data-abrir-acessibilidade>${IC('<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5c2.3.7 4.6 1 7 1s4.7-.3 7-1M12 9.5V15M9 21l3-6 3 6"/>')}Acessibilidade</button>
    </div>
    </div>
  </dialog>`;
}

const RODAPE = `<footer class="jf-rodape">
    <div class="jf-rodape-dentro">
      <div class="jf-rodape-topo"><a class="jf-marca jf-rodape-marca" href="index.html"><img class="jf-logo" src="src/logo-128.png" alt="" width="40" height="40"><span>JobFrame</span><span class="jf-visualmente-oculto">, página inicial</span></a></div>
      <p>Currículos sem custo, sem cadastro e sem enviar seus dados. Feito por Felipe Gustavo Bieco · © <span data-ano-atual>2026</span></p>
      <ul>
        <li><a href="sobre.html">Sobre</a></li>
        <li><a href="apoie.html">Apoie</a></li>
        <li><a href="privacidade.html">Privacidade</a></li>
              </ul>
    </div>
  </footer>`;

const FAIXA = readFileSync(join(pasta, "_faixa-apoio.html"), "utf8").trim();
const FICHA_INICIO = readFileSync(join(pasta, "_ficha-inicio.html"), "utf8").trim();

const enderecoDe = (arquivo) => site.endereco + (arquivo === "index.html" ? "" : arquivo);
const semAspas = (t) => String(t || "").replaceAll('"', "&quot;");

// Título, descrição e imagem que aparecem quando o link é colado no WhatsApp ou numa rede.
// O WhatsApp só mostra a imagem com endereço completo, por isso ela usa site.json.
function compartilhar(arquivo, meta) {
  if (meta.base === "raiz") return '  <meta name="robots" content="noindex">';
  return [
    `<link rel="canonical" href="${enderecoDe(arquivo)}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="JobFrame">',
    '<meta property="og:locale" content="pt_BR">',
    `<meta property="og:title" content="${semAspas(meta.titulo)}">`,
    `<meta property="og:description" content="${semAspas(meta.descricao)}">`,
    `<meta property="og:url" content="${enderecoDe(arquivo)}">`,
    `<meta property="og:image" content="${site.endereco}${nomeDaPrevia(arquivo)}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${semAspas((meta.previa || meta.titulo).replaceAll("*", ""))}">`,
    '<meta name="twitter:card" content="summary_large_image">',
  ].map((l) => "  " + l).join("\n");
}

for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith(".html") && !f.startsWith("_"))) {
  const { meta, corpo } = ler(arquivo);
  // A faixa de apoio não entra na Sobre, na Apoie nem nas telas de edição (faixa: nao).
  const comFaixa = meta.faixa !== "nao" && meta.rodape !== "nao";
  const inicial = arquivo === "index.html";
  const listaCss = [...(meta.css || "").split(/\s+/).filter(Boolean), ...(comFaixa ? ["assets/css/criador-cores.css", "assets/css/criador.css"] : [])];
  const css = [...new Set(listaCss)].map((c) => `  <link rel="stylesheet" href="${c}">`).join("\n");
  const listaJs = ["icones.js", "site.js", ...(meta.scripts || "").split(/\s+/).filter(Boolean), ...(comFaixa ? ["criador.js"] : []), ...(inicial ? ["criador-projetos.js"] : [])];
  const scripts = [...new Set(listaJs)]
    .map((s) => `  <script src="assets/js/${s}" defer></script>`).join("\n");
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
${meta.base === "raiz" ? BASE_RAIZ : ""}  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${meta.titulo}</title>
  <meta name="description" content="${meta.descricao || ""}">
  <meta name="theme-color" content="#101A2F">
${compartilhar(arquivo, meta)}
  <!-- Gerado por ferramentas/montar-paginas.mjs a partir de ferramentas/paginas/${arquivo}. Edite lá. -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Libre+Bodoni:ital,wght@0,400..700;1,400..700&family=Jost:ital,wght@0,300..600;1,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/jobframe.css">
${css}
  <link rel="stylesheet" href="assets/acessibilidade/acessibilidade.css">
  <link rel="icon" href="src/favicon.ico" sizes="any">
  <link rel="icon" href="src/favicon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="src/favicon.png" type="image/png" sizes="64x64">
  <link rel="apple-touch-icon" href="src/apple-touch-icon.png">
${scripts}
  <script src="assets/acessibilidade/acessibilidade.js" defer></script>
  <script src="assets/js/acessibilidade-jobframe.js" defer></script>
</head>
<body class="${[meta.corpo, meta.navInferior === "nao" ? "" : "com-nav-inferior"].filter(Boolean).join(" ")}">
  <a class="jf-pular" href="#conteudo">${meta.pular || "Pular para o conteúdo"}</a>
  ${topo(meta.ativo)}
${corpo.trim()}
  ${comFaixa ? (inicial ? FICHA_INICIO : FAIXA) : ""}
  ${meta.rodape === "nao" ? "" : RODAPE}
  ${meta.navInferior === "nao" ? "" : navInferior(meta.ativo)}
</body>
</html>
`;
  writeFileSync(join(raiz, arquivo), html);
  console.log(`${arquivo} montado`);
}

const paginas = readdirSync(pasta).filter((f) => f.endsWith(".html") && !f.startsWith("_") && f !== "404.html").sort((a, b) => (a === "index.html" ? -1 : b === "index.html" ? 1 : a.localeCompare(b)));
writeFileSync(join(raiz, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paginas.map((f) => `  <url><loc>${enderecoDe(f)}</loc></url>`).join("\n")}
</urlset>
`);
writeFileSync(join(raiz, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.endereco}sitemap.xml\n`);
console.log("sitemap.xml e robots.txt montados");
