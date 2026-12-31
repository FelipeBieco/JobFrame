/**
 * Menu de acessibilidade universal — versão em JavaScript puro (sem React).
 *
 * Conversão do pacote "acessibilidade-universal" 2.0.0 (React) para sites estáticos, como o GitHub Pages.
 * Mantém as mesmas classes CSS, os mesmos atributos data-a11y-* no <html>, as mesmas opções salvas,
 * os mesmos textos (pt-BR, en, es) e os mesmos atalhos. As "props" viram opções de iniciar():
 *
 *   const a11y = Acessibilidade.iniciar({ chaveArmazenamento: "meu-site-a11y", tema: { primaria: "#0f766e" } });
 *   a11y.abrirPainel();
 *
 * Os arquivos em origem/ (idiomas, lib, CSS, fontes) vêm do pacote original sem mudanças.
 * Este arquivo substitui AcessibilidadeProvider.jsx, Janela.jsx, PranchaComunicacao.jsx, GuiaLeitura.jsx e lib/foco.js.
 */
import {
  AlignJustify, BellRing, BookOpen, CaseSensitive, MousePointer2, Ruler, ScanLine, Captions, CircleCheck, CircleHelp, Contrast, Crosshair, Ear, Eye, Globe, Hand, Keyboard,
  LifeBuoy, Link2, MessageSquareText, Minus, MousePointer, Plus, RotateCw, Square, Type, Undo2, Volume2, X, Zap,
  Copy, Delete, Send, Trash2,
} from "lucide";
import { ehToque, vigiarArraste } from "./origem/lib/arraste.js";
import { seguirCorDoSite } from "./origem/lib/corDoSite.js";
import { IDIOMAS, categoriasDaPrancha, juntarTextos, resolverIdioma } from "./origem/textos.js";
import { SELETOR_AVISOS_PADRAO, piscarTela, vigiarAvisos, vigiarLegendas } from "./origem/lib/alertas.js";
import { vigiarCampos, escreverNoCampo, temCampoParaEscrever } from "./origem/lib/campoAtivo.js";
import { ativarVLibras, desativarVLibras } from "./origem/lib/vlibras.js";
import { falar, pararFala, textoSelecionado, vozDisponivel } from "./origem/lib/voz.js";

const cx = (...c) => c.filter(Boolean).join(" ");

const TAMANHOS = ["small", "normal", "large", "xlarge", "xxlarge"];
const TAMANHO_ESCALA = { small: 0.85, normal: 1, large: 1.15, xlarge: 1.3, xxlarge: 1.5 };
const MODOS_VISAO = ["normal", "deuteranopia", "protanopia", "tritanopia", "achromatopsia"];
const VELOCIDADES = [[0.75, "devagar"], [1, "normal"], [1.25, "rapido"]];
const FONTES_LEITURA = ["padrao", "legivel", "dislexia"];
const ESPACAMENTOS = ["normal", "medio", "amplo"];
const GUIAS = ["off", "regua", "mascara"];

export const CONFIG_PADRAO = {
  fontSize: "normal", highContrast: false, visionMode: "normal",
  reducedMotion: false, highlightLinks: false, enhancedFocus: false,
  libras: false, visualAlerts: false, captions: false,
  readSelection: false, speechRate: 1, boardButton: false,
  readingFont: "padrao", textSpacing: "normal", readingGuide: "off", bigCursor: false,
};

export const RECURSOS_PADRAO = {
  fonte: true, contraste: true, visao: true, leitura: true, libras: true, alertas: true,
  legendas: true, prancha: true, animacoes: true, navegacao: true, atalhos: true,
  texto: true, guia: true, cursor: true, gesto: true,
};

const VARIAVEIS_TEMA = {
  primaria: "--a11y-primaria", textoPrimaria: "--a11y-texto-primaria", destaque: "--a11y-destaque", textoDestaque: "--a11y-texto-destaque", fundo: "--a11y-fundo", texto: "--a11y-texto",
  superficie: "--a11y-superficie", superficieHover: "--a11y-superficie-hover", textoSuave: "--a11y-texto-suave",
  borda: "--a11y-borda", sucesso: "--a11y-sucesso", alerta: "--a11y-alerta", raio: "--a11y-raio", fonte: "--a11y-fonte",
  camada: "--a11y-camada", distancia: "--a11y-distancia", distanciaBaixo: "--a11y-distancia-baixo",
};

// ─── pequenas ferramentas de DOM ────────────────────────────────────────

/** el("button", { class: "x", onclick }, filhos...) — atributos com valor null/undefined/false ficam de fora. */
function el(tag, attrs, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
    else if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else n.setAttribute(k, v === true ? "" : String(v));
  }
  for (const f of filhos.flat(Infinity)) {
    if (f == null || f === false) continue;
    n.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return n;
}

const NS = "http://www.w3.org/2000/svg";
/** Ícone Lucide como <svg> (mesmos atributos que o lucide-react gera). */
function icone(no, { size = 24, strokeWidth = 2, title } = {}) {
  const svg = document.createElementNS(NS, "svg");
  const a = { xmlns: NS, width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": strokeWidth, "stroke-linecap": "round", "stroke-linejoin": "round", focusable: "false" };
  for (const [k, v] of Object.entries(a)) svg.setAttribute(k, String(v));
  if (title) { svg.setAttribute("role", "img"); const t = document.createElementNS(NS, "title"); t.textContent = title; svg.append(t); }
  else svg.setAttribute("aria-hidden", "true");
  const filhos = no[0] === "svg" ? no[2] : no;
  const pendurar = (pai, lista) => {
    for (const [tag, attrs, netos] of lista) {
      const f = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) if (v != null) f.setAttribute(k, String(v));
      if (netos) pendurar(f, netos);
      pai.append(f);
    }
  };
  pendurar(svg, filhos);
  return svg;
}

/** Símbolo internacional de acessibilidade (ONU, 2015). Com `solido`, o círculo é preenchido e a figura fica vazada na cor do botão. */
export function iconeAcessibilidade({ size = 24, strokeWidth = 1.8, solido = false, title } = {}) {
  return icone([
    ["circle", { cx: "12", cy: "12", r: solido ? "12" : "10.25", fill: solido ? "currentColor" : null, stroke: solido ? "none" : null }],
    ["circle", { class: solido ? "a11y-icone__cabeca" : null, cx: "12", cy: "6.4", r: "1.65", fill: "currentColor", stroke: "none" }],
    ["g", { class: solido ? "a11y-icone__figura" : null }, [
      ["path", { d: "M6.6 9.4c1.9.45 3.6.65 5.4.65s3.5-.2 5.4-.65" }],
      ["path", { d: "M12 10.05v3.7" }],
      ["path", { d: "M9.5 18.1 12 13.75l2.5 4.35" }],
    ]],
  ], { size, strokeWidth, title });
}

// ─── foco preso (antes: lib/foco.js, um hook do React) ─────────────────

const FOCAVEIS = [
  "a[href]", "button:not([disabled])", "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])", "textarea:not([disabled])", "[tabindex]:not([tabindex='-1'])",
  "[contenteditable='true']",
].join(",");
const focaveis = (e) => [...e.querySelectorAll(FOCAVEIS)].filter((n) => n.offsetParent !== null || n === document.activeElement);

/**
 * Prende o foco dentro de `elemento`: foca o primeiro item, Tab e Shift+Tab circulam lá dentro,
 * Esc chama `aoFechar`. Devolve a função que solta o foco e o devolve para quem estava antes.
 */
function prenderFoco(elemento, aoFechar) {
  const anterior = document.activeElement;
  const primeiro = focaveis(elemento)[0];
  (primeiro ?? elemento).focus({ preventScroll: true });
  const aoTeclar = (evento) => {
    if (evento.key === "Escape") { evento.stopPropagation(); aoFechar?.(); return; }
    if (evento.key !== "Tab") return;
    const lista = focaveis(elemento);
    if (!lista.length) { evento.preventDefault(); return; }
    const inicio = lista[0];
    const fim = lista[lista.length - 1];
    if (evento.shiftKey && document.activeElement === inicio) { evento.preventDefault(); fim.focus(); }
    else if (!evento.shiftKey && document.activeElement === fim) { evento.preventDefault(); inicio.focus(); }
  };
  elemento.addEventListener("keydown", aoTeclar);
  return () => {
    elemento.removeEventListener("keydown", aoTeclar);
    if (anterior instanceof HTMLElement && anterior.isConnected) anterior.focus({ preventScroll: true });
  };
}

// ─── configurações ─────────────────────────────────────────────────────

function lerConfiguracoes(chave, padrao) {
  try { return { ...padrao, ...JSON.parse(localStorage.getItem(chave) ?? "{}") }; } catch { return { ...padrao }; }
}

function aplicar(config, { contrasteGenerico, fonteBase }) {
  const raiz = document.documentElement;
  const escala = TAMANHO_ESCALA[config.fontSize] ?? 1;
  raiz.style.fontSize = escala === 1 ? "" : `${Math.round(fonteBase * escala)}px`;
  raiz.toggleAttribute("data-a11y-contraste", config.highContrast);
  raiz.toggleAttribute("data-a11y-contraste-generico", config.highContrast && contrasteGenerico);
  raiz.toggleAttribute("data-a11y-sem-animacao", config.reducedMotion);
  raiz.toggleAttribute("data-a11y-links", config.highlightLinks);
  raiz.toggleAttribute("data-a11y-foco", config.enhancedFocus);
  raiz.toggleAttribute("data-a11y-alertas", config.visualAlerts);
  raiz.toggleAttribute("data-a11y-cursor", config.bigCursor);
  const valor = (nome, atual, neutro) => (atual === neutro ? raiz.removeAttribute(nome) : raiz.setAttribute(nome, atual));
  valor("data-a11y-fonte", config.readingFont, "padrao");
  valor("data-a11y-espacamento", config.textSpacing, "normal");
  if (config.visionMode === "normal") raiz.removeAttribute("data-a11y-visao");
  else raiz.setAttribute("data-a11y-visao", config.visionMode);
}

function limpar() {
  const raiz = document.documentElement;
  raiz.style.fontSize = "";
  ["contraste", "contraste-generico", "sem-animacao", "links", "foco", "alertas", "visao", "fonte", "espacamento", "cursor"]
    .forEach((n) => raiz.removeAttribute(`data-a11y-${n}`));
}

// ─── guia de leitura (antes: GuiaLeitura.jsx) ─────────────────────────

function criarGuia(modo) {
  const guia = el("div", { class: `a11y-guia a11y-guia--${modo}`, "aria-hidden": "true", "data-testid": "a11y-guia" });
  let quadro = 0;
  let y = window.innerHeight / 3;
  let x = window.innerWidth / 2;
  let alvo = null;
  const alturaDaLinha = () => {
    const e = alvo ?? document.elementFromPoint(x, y);
    if (!(e instanceof Element) || e.closest(".a11y-escopo")) return null;
    const css = getComputedStyle(e);
    const linha = parseFloat(css.lineHeight);
    return Number.isFinite(linha) ? linha : parseFloat(css.fontSize) * 1.3;
  };
  const posicionar = () => {
    quadro = 0;
    guia.style.setProperty("--a11y-guia-y", `${y}px`);
    const linha = alturaDaLinha();
    if (linha) guia.style.setProperty("--a11y-guia-linha", `${Math.round(linha)}px`);
    alvo = null;
  };
  const mover = (novoY, novoX = x, elemento = null) => {
    y = novoY; x = novoX; alvo = elemento;
    if (!quadro) quadro = requestAnimationFrame(posicionar);
  };
  const aoMover = (e) => mover(e.clientY, e.clientX);
  const aoTocar = (e) => e.touches[0] && mover(e.touches[0].clientY, e.touches[0].clientX);
  const aoFocar = (e) => {
    if (!(e.target instanceof Element) || e.target.closest(".a11y-escopo")) return;
    const r = e.target.getBoundingClientRect();
    mover(r.top + r.height / 2, r.left + r.width / 2, e.target);
  };
  posicionar();
  window.addEventListener("pointermove", aoMover, { passive: true });
  window.addEventListener("touchmove", aoTocar, { passive: true });
  document.addEventListener("focusin", aoFocar);
  return {
    elemento: guia,
    destruir() {
      cancelAnimationFrame(quadro);
      window.removeEventListener("pointermove", aoMover);
      window.removeEventListener("touchmove", aoTocar);
      document.removeEventListener("focusin", aoFocar);
      guia.remove();
    },
  };
}

// ─── janela modal (antes: Janela.jsx) ──────────────────────────────────

let contadorIds = 0;
const novoId = (prefixo) => `${prefixo}-${++contadorIds}`;

/** Abre uma janela modal no <body>. Devolve { corpo, fechar }. */
function abrirJanela({ titulo, icone: Icone, rotuloFechar = "Fechar", descricaoId, className = "", conteudo, aoFechar }) {
  const tituloId = novoId("a11y-janela-titulo");
  let soltar = null;
  const fechar = () => {
    if (!raiz.isConnected) return;
    raiz.remove();
    soltar?.();
    aoFechar?.();
  };
  const corpo = el("div", { class: "a11y-janela__corpo", tabindex: "0", role: "region", "aria-labelledby": tituloId }, conteudo);
  const janela = el("div", { role: "dialog", "aria-modal": "true", "aria-labelledby": tituloId, "aria-describedby": descricaoId, tabindex: "-1", class: `a11y-janela ${className}` },
    el("div", { class: "a11y-janela__topo" },
      el("h2", { id: tituloId, class: "a11y-janela__titulo" }, Icone ? icone(Icone, { size: 20 }) : null, " ", titulo),
      el("button", { type: "button", class: "a11y-janela__fechar", "aria-label": rotuloFechar, onclick: () => fechar() }, icone(X, { size: 18 }))),
    corpo);
  const raiz = el("div", { class: "a11y-escopo" }, el("div", { class: "a11y-janela__fundo", "aria-hidden": "true", onclick: () => fechar() }), janela);
  document.body.append(raiz);
  soltar = prenderFoco(janela, fechar);
  return { raiz, janela, corpo, fechar };
}

// ─── o menu ────────────────────────────────────────────────────────────

let instancia = null;

/**
 * Liga o menu na página. Todas as opções são opcionais e têm o mesmo nome e efeito das props do pacote React.
 * Chamar de novo troca a instância anterior.
 */
export function iniciar(opcoes = {}) {
  if (instancia) instancia.destruir();
  instancia = criarMenu(opcoes);
  return instancia.api;
}

export function obter() { return instancia?.api ?? null; }

function criarMenu(opcoes) {
  const {
    tema, textos: textosProjeto, seletorIdioma, recursos: recursosProjeto, mostrarBotao = true, posicao = "direita",
    chaveArmazenamento = "a11y-config", configInicial, prancha: conjuntosPrancha = ["basico"], categoriasPrancha,
    seletorAvisos = SELETOR_AVISOS_PADRAO, contrasteGenerico = true, fonteBase = 16, aoAvisar, aoMudar,
    lugarDoBotao, seletorBotoes = "[data-abrir-acessibilidade]",
  } = opcoes;

  let idiomaPedido = opcoes.idioma || document.documentElement.lang || "pt-BR";
  let t; let cartoesPrancha;
  const calcularTextos = () => {
    const idiomaMenu = resolverIdioma(idiomaPedido);
    t = juntarTextos(IDIOMAS[idiomaMenu].textos, textosProjeto);
    cartoesPrancha = categoriasPrancha ?? categoriasDaPrancha(idiomaMenu, [].concat(conjuntosPrancha));
  };
  calcularTextos();

  const recursos = { ...RECURSOS_PADRAO, ...recursosProjeto };
  const padrao = { ...CONFIG_PADRAO, ...configInicial };
  let config = lerConfiguracoes(chaveArmazenamento, padrao);
  let aberto = false;
  let lado = "direita";
  let arrastando = false;
  let status = t.painel.statusPadrao;
  let tempoStatus = 0;
  const limpezas = [];        // efeitos ligados enquanto o menu existe
  const efeitos = {};         // efeitos que ligam/desligam conforme a configuração
  const voz = () => ({ idioma: idiomaPedido, velocidade: config.speechRate });

  // Tema: grava só as variáveis passadas; o resto vem do CSS.
  const raizHtml = document.documentElement;
  const usadas = Object.entries(tema || {}).filter(([k, v]) => VARIAVEIS_TEMA[k] && v != null);
  usadas.forEach(([k, v]) => raizHtml.style.setProperty(VARIAVEIS_TEMA[k], String(v)));
  limpezas.push(() => usadas.forEach(([k]) => raizHtml.style.removeProperty(VARIAVEIS_TEMA[k])));
  if (!tema?.primaria) limpezas.push(seguirCorDoSite());

  if (recursos.prancha) limpezas.push(vigiarCampos());

  // ── avisos ──
  let caixaAvisos = null;
  function avisar(mensagem, tipo = "info") {
    if (aoAvisar) { aoAvisar(mensagem, tipo); return; }
    if (!caixaAvisos) return;
    if (!caixaAvisos.isConnected) escopo.append(caixaAvisos);
    while (caixaAvisos.children.length >= 3) caixaAvisos.firstElementChild.remove();
    const aviso = el("div", { "data-a11y-aviso": true, class: `a11y-aviso a11y-aviso--${tipo}` }, mensagem);
    caixaAvisos.append(aviso);
    setTimeout(() => { aviso.remove(); if (!caixaAvisos.children.length) caixaAvisos.remove(); }, config.visualAlerts ? 10000 : 4000);
  }

  // ── estrutura fixa ──
  const escopo = el("div", { class: cx("a11y-escopo", posicao === "esquerda" && "a11y-escopo--esquerda") });
  const filtros = document.createElementNS(NS, "svg");
  filtros.setAttribute("class", "a11y-filtros");
  filtros.setAttribute("aria-hidden", "true");
  filtros.setAttribute("focusable", "false");
  filtros.innerHTML = `<defs>
    <filter id="a11y-deuteranopia"><feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"/></filter>
    <filter id="a11y-protanopia"><feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"/></filter>
    <filter id="a11y-tritanopia"><feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"/></filter>
    <filter id="a11y-achromatopsia"><feColorMatrix type="saturate" values="0"/></filter></defs>`;

  let guia = null;
  let gatilho = null;
  let gatilhoPrancha = null;
  let fundo = null;
  let painel = null;
  let soltarFoco = null;
  let refs = {};

  // ── painel ──
  const opcao = (props, ...filhos) => {
    const { ativo, className, ...resto } = props;
    return el("button", { type: "button", "aria-pressed": ativo === undefined ? null : String(!!ativo), class: cx("a11y-opcao", ativo && "a11y-opcao--ativa", className), ...resto }, ...filhos);
  };
  const secao = (Icone, titulo, ...filhos) => el("section", { class: "a11y-painel__secao" },
    el("h3", { class: "a11y-painel__secao-titulo" }, icone(Icone, { size: 14 }), " ", titulo), ...filhos);
  // Cada botão liga/desliga guarda como calcular o próprio estado: o visual é atualizado sem recriar o painel.
  const toggles = [];
  const alternavel = (ativoDe, props, ...filhos) => { const b = opcao({ ...props, ativo: ativoDe(config) }, ...filhos); toggles.push([b, ativoDe]); return b; };

  function montarPainel() {
    toggles.length = 0;
    refs = {};
    const ic = (n) => icone(n, { size: 14 });
    const conteudo = el("div", { class: "a11y-painel__conteudo" });

    if (seletorIdioma) {
      const s = typeof seletorIdioma === "function" ? seletorIdioma() : seletorIdioma;
      conteudo.append(secao(Globe, t.secoes.idioma, s));
    }
    if (recursos.fonte) {
      refs.menos = opcao({ className: "a11y-opcao--curta", onclick: () => mudarFonte(-1) }, ic(Minus), " ", el("strong", {}, "A-"), el("span", { class: "a11y-sr-only" }, " ", t.fonte.diminuir));
      refs.valorFonte = el("span", { class: "a11y-painel__fonte-valor", "aria-live": "polite" });
      refs.mais = opcao({ className: "a11y-opcao--curta", onclick: () => mudarFonte(1) }, el("strong", {}, "A+"), el("span", { class: "a11y-sr-only" }, " ", t.fonte.aumentar), " ", ic(Plus));
      conteudo.append(secao(Type, t.secoes.fonte,
        el("div", { class: "a11y-painel__fonte" }, refs.menos, refs.valorFonte, refs.mais),
        opcao({ onclick: () => atualizar({ fontSize: "normal" }) }, ic(Undo2), " ", t.fonte.padrao)));
    }
    if (recursos.texto) {
      const idF = novoId("a11y-rotulo-fonte-leitura");
      const idE = novoId("a11y-rotulo-espacamento");
      conteudo.append(secao(CaseSensitive, t.secoes.texto,
        el("p", { class: "a11y-rotulo", id: idF }, t.texto.fonte),
        el("div", { class: "a11y-grupo", role: "group", "aria-labelledby": idF },
          FONTES_LEITURA.map((f) => alternavel((c) => c.readingFont === f, { className: `a11y-opcao--fonte-${f}`, onclick: () => atualizar({ readingFont: f }) }, t.texto[f]))),
        el("p", { class: "a11y-dica" }, t.texto.fonteDica),
        el("p", { class: "a11y-rotulo", id: idE }, ic(AlignJustify), " ", t.texto.espacamento),
        el("div", { class: "a11y-grupo", role: "group", "aria-labelledby": idE },
          ESPACAMENTOS.map((e) => alternavel((c) => c.textSpacing === e, { className: "a11y-opcao--curta", onclick: () => atualizar({ textSpacing: e }) }, t.texto[`espacamento_${e}`]))),
        el("p", { class: "a11y-dica" }, t.texto.espacamentoDica)));
    }
    if (recursos.contraste) {
      conteudo.append(secao(Contrast, t.secoes.contraste,
        alternavel((c) => c.highContrast, { onclick: () => alternar("highContrast") }, ic(Contrast), " ", t.contraste.alto),
        el("p", { class: "a11y-dica" }, t.contraste.dica)));
    }
    if (recursos.visao) {
      conteudo.append(secao(Eye, t.secoes.visao,
        MODOS_VISAO.map((m) => alternavel((c) => c.visionMode === m, { onclick: () => atualizar({ visionMode: m }) }, ic(Eye), " ", t.visao[m])),
        el("p", { class: "a11y-dica" }, t.visao.dica)));
    }
    if (recursos.leitura) {
      const filhos = [alternavel((c) => c.highlightLinks, { onclick: () => alternar("highlightLinks") }, ic(Link2), " ", t.leitura.destacarLinks)];
      if (recursos.guia) {
        const idG = novoId("a11y-rotulo-guia");
        filhos.push(
          el("p", { class: "a11y-rotulo", id: idG }, ic(Ruler), " ", t.leitura.guia),
          el("div", { class: "a11y-grupo", role: "group", "aria-labelledby": idG },
            GUIAS.map((g) => alternavel((c) => c.readingGuide === g, { className: "a11y-opcao--curta", onclick: () => atualizar({ readingGuide: g }) },
              g === "mascara" ? ic(ScanLine) : null, " ", t.leitura[`guia_${g}`]))),
          el("p", { class: "a11y-dica" }, t.leitura.guiaDica));
      }
      if (vozDisponivel()) {
        filhos.push(
          alternavel((c) => c.readSelection, { onclick: () => alternar("readSelection") }, ic(Volume2), " ", t.leitura.lerSelecao),
          opcao({ onclick: () => { const tx = textoSelecionado(); if (tx.trim()) falar(tx, voz()); else avisar(t.leitura.semSelecao, "info"); } }, ic(Volume2), " ", t.leitura.lerAgora),
          opcao({ onclick: pararFala }, ic(Square), " ", t.leitura.parar),
          el("div", { class: "a11y-painel__velocidade", role: "group", "aria-label": t.leitura.velocidade },
            VELOCIDADES.map(([v, r]) => alternavel((c) => c.speechRate === v, { className: "a11y-opcao--curta", onclick: () => atualizar({ speechRate: v }) }, t.leitura[r]))));
      }
      conteudo.append(secao(BookOpen, t.secoes.leitura, filhos));
    }
    if (recursos.libras || recursos.alertas || recursos.legendas) {
      conteudo.append(secao(Ear, t.secoes.audicao,
        recursos.libras ? [alternavel((c) => c.libras, { onclick: () => alternar("libras") }, ic(Hand), " ", t.audicao.libras), el("p", { class: "a11y-dica" }, t.audicao.librasDica)] : null,
        recursos.alertas ? [alternavel((c) => c.visualAlerts, { onclick: () => alternar("visualAlerts") }, ic(BellRing), " ", t.audicao.alertas), el("p", { class: "a11y-dica" }, t.audicao.alertasDica)] : null,
        recursos.legendas ? [alternavel((c) => c.captions, { onclick: () => alternar("captions") }, ic(Captions), " ", t.audicao.legendas), el("p", { class: "a11y-dica" }, t.audicao.legendasDica)] : null));
    }
    if (recursos.prancha) {
      conteudo.append(secao(MessageSquareText, t.secoes.comunicacao,
        opcao({ onclick: () => { definirAberto(false); abrirPrancha(); } }, ic(MessageSquareText), " ", t.comunicacao.abrirPrancha),
        alternavel((c) => c.boardButton, { onclick: () => alternar("boardButton") }, ic(Plus), " ", t.comunicacao.botaoSempre),
        el("p", { class: "a11y-dica" }, t.comunicacao.dica)));
    }
    if (recursos.animacoes) {
      conteudo.append(secao(Zap, t.secoes.animacoes,
        alternavel((c) => c.reducedMotion, { onclick: () => alternar("reducedMotion") }, ic(Zap), " ", t.animacoes.reduzir)));
    }
    if (recursos.navegacao) {
      conteudo.append(secao(MousePointer, t.secoes.navegacao,
        recursos.atalhos || recursos.gesto ? opcao({ onclick: (e) => abrirAtalhos(e.currentTarget) }, ic(Keyboard), " ", t.navegacao.atalhos) : null,
        alternavel((c) => c.enhancedFocus, { onclick: () => alternar("enhancedFocus") }, ic(Crosshair), " ", t.navegacao.foco),
        recursos.cursor ? alternavel((c) => c.bigCursor, { onclick: () => alternar("bigCursor") }, ic(MousePointer2), " ", t.navegacao.cursor) : null));
    }
    conteudo.append(secao(LifeBuoy, t.secoes.ajuda,
      opcao({ onclick: () => atualizar({ ...padrao }, t.painel.statusRestaurado) }, ic(RotateCw), " ", t.ajuda.restaurar),
      opcao({ onclick: () => abrirAjuda() }, ic(CircleHelp), " ", t.ajuda.ajuda)));

    refs.status = el("span");
    const novo = el("div", { role: "dialog", "aria-label": t.painel.titulo, class: "a11y-painel" },
      el("div", { class: "a11y-painel__topo" },
        el("h2", { class: "a11y-painel__titulo" }, iconeAcessibilidade({ size: 22 }), " ", t.painel.titulo),
        el("button", { type: "button", class: "a11y-painel__fechar", onclick: () => definirAberto(false), "aria-label": t.painel.fechar }, icone(X, { size: 18 }))),
      conteudo,
      el("div", { class: "a11y-painel__rodape", "aria-live": "polite" },
        el("p", { class: "a11y-painel__status" }, icone(CircleCheck, { size: 14 }), " ", refs.status),
        el("small", {}, t.painel.rodape)));
    return novo;
  }

  // O botão flutuante fica no começo da ordem do Tab: logo depois de `lugarDoBotao` (o link "Pular para o conteúdo")
  // ou, sem ele, no início da página, como o provedor do pacote React faz.
  const escopoBotao = el("div", { class: cx("a11y-escopo a11y-escopo--botao", posicao === "esquerda" && "a11y-escopo--esquerda") });
  function colocarEscopoBotao() {
    const depoisDe = typeof lugarDoBotao === "string" ? document.querySelector(lugarDoBotao) : lugarDoBotao;
    if (depoisDe) depoisDe.after(escopoBotao); else document.body.prepend(escopoBotao);
  }
  function montarGatilhos() {
    gatilho?.remove();
    gatilho = null;
    if (mostrarBotao) {
      gatilho = el("button", { type: "button", class: "a11y-gatilho", onclick: () => abrirPainel(), "aria-label": t.painel.abrir, "aria-expanded": "false", "aria-haspopup": "dialog", title: `${t.painel.titulo} (Alt + A)` },
        iconeAcessibilidade({ size: 30, strokeWidth: 2.1, solido: true }));
      escopoBotao.append(gatilho);
      if (!escopoBotao.isConnected) colocarEscopoBotao();
    } else escopoBotao.remove();
  }

  function montarTudo() {
    const estavaAberto = aberto;
    if (estavaAberto) definirAberto(false, { semFoco: true });
    escopo.replaceChildren();
    caixaAvisos = el("div", { class: "a11y-avisos", role: "status", "aria-live": "polite" });
    montarGatilhos();
    painel = montarPainel();
    escopo.append(filtros);
    escopo.append(painel);
    status = t.painel.statusPadrao;
    sincronizar();
    if (estavaAberto) definirAberto(true);
  }

  // ── estado → tela ──
  function sincronizar() {
    toggles.forEach(([b, ativoDe]) => {
      const ativo = !!ativoDe(config);
      b.setAttribute("aria-pressed", String(ativo));
      b.classList.toggle("a11y-opcao--ativa", ativo);
    });
    if (refs.valorFonte) {
      const i = TAMANHOS.indexOf(config.fontSize);
      refs.valorFonte.textContent = `${Math.round((TAMANHO_ESCALA[config.fontSize] ?? 1) * 100)}%`;
      refs.menos.disabled = i === 0;
      refs.mais.disabled = i === TAMANHOS.length - 1;
    }
    if (refs.status) refs.status.textContent = status;
    painel.inert = !aberto;
    painel.classList.toggle("a11y-painel--aberto", aberto);
    painel.classList.toggle("a11y-painel--esquerda", lado === "esquerda");
    painel.classList.toggle("a11y-painel--arrastando", arrastando);
    if (aberto) painel.setAttribute("aria-modal", "true"); else painel.removeAttribute("aria-modal");
    gatilho?.setAttribute("aria-expanded", String(aberto));
    if (seletorBotoes) document.querySelectorAll(seletorBotoes).forEach((b) => b.hasAttribute("aria-expanded") && b.setAttribute("aria-expanded", String(aberto)));

    // Guia de leitura
    const modoGuia = recursos.guia ? config.readingGuide : "off";
    if (guia && guia.modo !== modoGuia) { guia.destruir(); guia = null; }
    if (!guia && modoGuia && modoGuia !== "off") {
      guia = criarGuia(modoGuia);
      guia.modo = modoGuia;
      escopo.prepend(guia.elemento);
    }

    // Botão da prancha sempre visível
    const querBotaoPrancha = recursos.prancha && config.boardButton;
    if (querBotaoPrancha && !gatilhoPrancha) {
      gatilhoPrancha = el("button", { type: "button", class: cx("a11y-prancha-gatilho", !mostrarBotao && "a11y-prancha-gatilho--sozinho"), onclick: () => abrirPrancha(), "aria-label": t.prancha.abrir, title: `${t.prancha.titulo} (Alt + P)` },
        icone(MessageSquareText, { size: 22 }));
      (gatilho ? gatilho.after(gatilhoPrancha) : escopo.insertBefore(gatilhoPrancha, painel));
    } else if (!querBotaoPrancha && gatilhoPrancha) { gatilhoPrancha.remove(); gatilhoPrancha = null; }
  }

  // Fechado, o painel troca de lado sem animar, para não atravessar a tela.
  function mudarLado(novo) {
    if (novo === lado || aberto) return;
    lado = novo;
    painel.style.transition = "none";
    painel.classList.toggle("a11y-painel--esquerda", lado === "esquerda");
    painel.getBoundingClientRect();
    painel.style.transition = "";
  }
  function colocarFundo() {
    if (fundo) return;
    fundo = el("div", { class: "a11y-painel__fundo", "aria-hidden": "true", onclick: () => definirAberto(false) });
    painel.before(fundo);
  }
  function abrirPainel() { mudarLado("direita"); definirAberto(true); }
  function alternarPainel() { if (aberto) definirAberto(false); else abrirPainel(); }
  function definirAberto(valor, { semFoco } = {}) {
    if (valor === aberto) return;
    aberto = valor;
    if (aberto) {
      colocarFundo();
      sincronizar();
      soltarFoco = prenderFoco(painel, () => definirAberto(false));
    } else {
      fundo?.remove();
      fundo = null;
      sincronizar();
      const soltar = soltarFoco;
      soltarFoco = null;
      if (soltar && !semFoco) soltar();
    }
  }

  if (recursos.gesto) {
    limpezas.push(vigiarArraste({
      estado: () => ({ aberto, lado, largura: painel?.offsetWidth || 380 }),
      aoComecar: () => {
        if (!aberto) mudarLado("esquerda");
        escopo.style.setProperty("--a11y-arraste", aberto ? "1" : "0");
        arrastando = true;
        colocarFundo();
        fundo.classList.add("a11y-painel__fundo--arrastando");
        sincronizar();
      },
      aoMover: (fracao) => escopo.style.setProperty("--a11y-arraste", String(fracao)),
      aoTerminar: (ficaAberto) => {
        arrastando = false;
        fundo?.classList.remove("a11y-painel__fundo--arrastando");
        if (ficaAberto === aberto) {
          if (!aberto) { fundo?.remove(); fundo = null; }
          sincronizar();
        } else definirAberto(ficaAberto);
      },
    }));
  }

  function aplicarEfeitos() {
    aplicar(config, { contrasteGenerico, fonteBase });
    aoMudar?.(config);
    try { localStorage.setItem(chaveArmazenamento, JSON.stringify(config)); } catch { /* navegação privada */ }

    const liga = (nome, quer, ligar) => {
      if (quer && !efeitos[nome]) efeitos[nome] = ligar() || (() => {});
      else if (!quer && efeitos[nome]) { efeitos[nome](); delete efeitos[nome]; }
    };
    liga("alertas", config.visualAlerts && recursos.alertas, () => vigiarAvisos(seletorAvisos));
    liga("legendas", config.captions && recursos.legendas, () => vigiarLegendas());
    liga("leitura", config.readSelection && recursos.leitura, () => {
      let ultima = "";
      const ler = () => {
        const texto = textoSelecionado().trim();
        if (texto.length > 1 && texto !== ultima) falar(texto, voz());
        ultima = texto;
      };
      document.addEventListener("mouseup", ler);
      document.addEventListener("keyup", ler);
      return () => { document.removeEventListener("mouseup", ler); document.removeEventListener("keyup", ler); pararFala(); };
    });
    if (config.libras && recursos.libras) ativarVLibras().catch(() => avisar(t.audicao.librasErro, "erro"));
    else desativarVLibras();
  }

  function atualizar(mudanca, mensagem = t.painel.statusSalvo) {
    const parte = typeof mudanca === "function" ? mudanca(config) : mudanca;
    config = { ...config, ...parte };
    status = mensagem;
    aplicarEfeitos();
    sincronizar();
    clearTimeout(tempoStatus);
    if (status !== t.painel.statusPadrao) {
      tempoStatus = setTimeout(() => { status = t.painel.statusPadrao; sincronizar(); }, 2000);
    }
  }

  const mudarFonte = (passo) => atualizar((atual) => {
    const i = Math.min(TAMANHOS.length - 1, Math.max(0, TAMANHOS.indexOf(atual.fontSize) + passo));
    return { fontSize: TAMANHOS[i] };
  });
  const alternar = (chave) => atualizar((atual) => ({ [chave]: !atual[chave] }));

  // ── janelas: atalhos e ajuda ──
  let janelaAberta = null;
  function abrirAtalhos() {
    janelaAberta?.fechar();
    const grupos = [
      recursos.atalhos && [t.atalhos.teclado, t.atalhos.itens],
      recursos.gesto && [t.atalhos.toque, t.atalhos.gestos],
    ].filter(Boolean);
    // No celular, primeiro o que dá para fazer com o dedo.
    if (ehToque()) grupos.reverse();
    janelaAberta = abrirJanela({
      titulo: t.atalhos.titulo, icone: Keyboard, rotuloFechar: t.ajuda.fechar, aoFechar: () => { janelaAberta = null; },
      conteudo: grupos.map(([titulo, itens]) => [
        el("h3", { class: "a11y-ajuda__titulo" }, titulo),
        el("ul", { class: "a11y-atalhos" }, itens.map(([teclas, descricao]) =>
          el("li", { class: "a11y-atalho" }, el("span", { class: "a11y-teclas" }, teclas.map((k) => el("kbd", {}, k))), el("span", {}, descricao)))),
      ]),
    });
  }
  function abrirAjuda() {
    janelaAberta?.fechar();
    janelaAberta = abrirJanela({
      titulo: t.ajuda.tituloJanela, icone: CircleHelp, rotuloFechar: t.ajuda.fechar, aoFechar: () => { janelaAberta = null; },
      conteudo: [
        el("h3", { class: "a11y-ajuda__titulo" }, t.ajuda.comoUsar),
        el("ul", { class: "a11y-ajuda" }, t.ajuda.itens.map(([titulo, texto]) => el("li", {}, el("strong", {}, `${titulo}:`), " ", texto))),
        el("p", { class: "a11y-ajuda__dica" }, el("strong", {}, t.ajuda.dicaRotulo), " ", t.ajuda.dica),
      ],
    });
  }

  // ── prancha de comunicação (antes: PranchaComunicacao.jsx) ──
  const chavePrancha = `${chaveArmazenamento}-prancha`;
  const lerFrases = () => { try { return JSON.parse(localStorage.getItem(chavePrancha) ?? "[]"); } catch { return []; } };
  const prancha = { janela: null, categoria: null, frase: [], minhas: lerFrases() };
  const salvarFrases = () => { try { localStorage.setItem(chavePrancha, JSON.stringify(prancha.minhas)); } catch { /* sem armazenamento */ } };

  function abrirPrancha() {
    if (!recursos.prancha) return;
    if (prancha.janela) return;
    const tp = t.prancha;
    const ids = novoId("a11y-prancha");
    if (!prancha.categoria || !(prancha.categoria === "minhas" || cartoesPrancha.some((c) => c.id === prancha.categoria))) {
      prancha.categoria = cartoesPrancha[0]?.id ?? "minhas";
    }
    const texto = () => prancha.frase.map((p) => p.texto).join(" ");

    const fraseCaixa = el("div", { class: "a11y-prancha__frase", "aria-live": "polite", "aria-label": tp.fraseRotulo });
    const bFalar = el("button", { type: "button", class: "a11y-prancha__acao a11y-prancha__acao--principal", onclick: () => falar(texto(), voz()) }, icone(Volume2, { size: 18 }), " ", tp.falar);
    const bUsar = el("button", { type: "button", class: "a11y-prancha__acao", onclick: usarNaMensagem }, icone(Send, { size: 18 }), " ", tp.usar);
    const bCopiar = el("button", { type: "button", class: "a11y-prancha__acao", onclick: copiar }, icone(Copy, { size: 18 }), " ", tp.copiar);
    const bApagar = el("button", { type: "button", class: "a11y-prancha__acao", onclick: () => { prancha.frase = prancha.frase.slice(0, -1); desenharFrase(); } }, icone(Delete, { size: 18 }), " ", tp.apagarUltimo);
    const bLimpar = el("button", { type: "button", class: "a11y-prancha__acao", onclick: () => { prancha.frase = []; desenharFrase(); } }, icone(Trash2, { size: 18 }), " ", tp.limpar);

    const categorias = [...cartoesPrancha.map((c) => ({ id: c.id, titulo: c.titulo })), { id: "minhas", titulo: tp.minhas }];
    const abas = categorias.map((c) => el("button", { type: "button", role: "tab", "aria-controls": `${ids}-cartoes`, "data-categoria": c.id, class: "a11y-prancha__categoria", onclick: () => { prancha.categoria = c.id; desenharCartoes(); } }, c.titulo));
    const grade = el("div", { id: `${ids}-cartoes`, role: "tabpanel", class: "a11y-prancha__cartoes" });

    const campoNova = el("input", { id: `${ids}-nova`, class: "a11y-campo", maxlength: "120", placeholder: tp.novaExemplo });
    const bSalvar = el("button", { type: "submit", class: "a11y-prancha__acao", disabled: true }, icone(Plus, { size: 18 }), " ", tp.salvar);
    const bApagarMinhas = el("button", { type: "button", class: "a11y-prancha__acao", onclick: () => { prancha.minhas = []; salvarFrases(); desenharCartoes(); } }, icone(Trash2, { size: 18 }), " ", tp.apagarMinhas);
    campoNova.addEventListener("input", () => { bSalvar.disabled = !campoNova.value.trim(); });
    const formNova = el("form", { class: "a11y-prancha__nova" },
      el("label", { for: `${ids}-nova`, class: "a11y-sr-only" }, tp.novaRotulo), campoNova, bSalvar, bApagarMinhas);
    formNova.addEventListener("submit", (e) => {
      e.preventDefault();
      const limpa = campoNova.value.trim();
      if (!limpa || prancha.minhas.includes(limpa)) return;
      prancha.minhas = [...prancha.minhas, limpa].slice(-30);
      salvarFrases();
      campoNova.value = "";
      bSalvar.disabled = true;
      desenharCartoes();
    });

    function desenharFrase() {
      fraseCaixa.replaceChildren(...(prancha.frase.length
        ? prancha.frase.map((p) => el("span", { class: "a11y-prancha__palavra", translate: "no" }, el("span", { "aria-hidden": "true" }, p.simbolo), " ", p.texto))
        : [el("span", { class: "a11y-suave" }, tp.fraseVazia)]));
      const vazia = !prancha.frase.length;
      bFalar.disabled = vazia || !vozDisponivel();
      [bUsar, bCopiar, bApagar, bLimpar].forEach((b) => { b.disabled = vazia; });
      if (temCampoParaEscrever()) bUsar.removeAttribute("title"); else bUsar.title = tp.usarDica;
    }
    function desenharCartoes() {
      abas.forEach((a) => {
        const sel = a.dataset.categoria === prancha.categoria;
        a.setAttribute("aria-selected", String(sel));
        a.classList.toggle("a11y-prancha__categoria--ativa", sel);
      });
      const cartoes = prancha.categoria === "minhas"
        ? prancha.minhas.map((f) => ["💬", f])
        : cartoesPrancha.find((c) => c.id === prancha.categoria)?.cartoes ?? [];
      grade.replaceChildren(...cartoes.map(([simbolo, palavra]) => el("button", {
        type: "button", class: "a11y-prancha__cartao",
        onclick: (e) => {
          // Usa o texto da tela, que pode ter sido traduzido por um tradutor de página.
          const p = e.currentTarget.querySelector(".a11y-prancha__rotulo").textContent;
          prancha.frase = [...prancha.frase, { simbolo, texto: p }];
          if (vozDisponivel()) falar(p, voz());
          desenharFrase();
        },
      }, el("span", { class: "a11y-prancha__simbolo", "aria-hidden": "true" }, simbolo), el("span", { class: "a11y-prancha__rotulo" }, palavra))));
      if (prancha.categoria === "minhas" && !prancha.minhas.length) grade.append(el("p", { class: "a11y-suave" }, tp.minhasVazio));
      formNova.hidden = prancha.categoria !== "minhas";
      bApagarMinhas.hidden = !prancha.minhas.length;
    }
    function usarNaMensagem() {
      if (escreverNoCampo(texto())) {
        avisar(tp.usada, "sucesso");
        prancha.frase = [];
        prancha.janela?.fechar();
      } else avisar(tp.semCampo, "info");
    }
    async function copiar() {
      try { await navigator.clipboard.writeText(texto()); avisar(tp.copiada, "sucesso"); } catch { avisar(tp.erroCopiar, "erro"); }
    }

    desenharFrase();
    desenharCartoes();
    prancha.janela = abrirJanela({
      titulo: tp.titulo, icone: MessageSquareText, rotuloFechar: tp.fechar, descricaoId: `${ids}-ajuda`, className: "a11y-prancha",
      aoFechar: () => { prancha.janela = null; },
      conteudo: el("div", { "data-sem-captura": true, class: "a11y-prancha__conteudo" },
        el("p", { id: `${ids}-ajuda`, class: "a11y-prancha__instrucao" }, tp.instrucao),
        fraseCaixa,
        el("div", { class: "a11y-prancha__acoes" }, bFalar, bUsar, bCopiar, bApagar, bLimpar),
        el("div", { class: "a11y-prancha__categorias", role: "tablist", "aria-label": tp.categorias }, abas),
        grade, formNova),
    });
  }
  const alternarPrancha = () => (prancha.janela ? prancha.janela.fechar() : abrirPrancha());

  // ── atalhos Alt + tecla (tecla física; ignora AltGr) ──
  const aoTeclar = (evento) => {
    if (!evento.altKey || evento.ctrlKey || evento.metaKey) return;
    const tecla = evento.code;
    if (tecla === "KeyA") alternarPainel();
    else if (recursos.fonte && (tecla === "Equal" || tecla === "NumpadAdd")) mudarFonte(1);
    else if (recursos.fonte && (tecla === "Minus" || tecla === "NumpadSubtract")) mudarFonte(-1);
    else if (recursos.contraste && tecla === "KeyC") alternar("highContrast");
    else if (recursos.prancha && tecla === "KeyP") alternarPrancha();
    else if (recursos.leitura && tecla === "KeyL") falar(textoSelecionado(), voz());
    else if (recursos.guia && tecla === "KeyR") atualizar((a) => ({ readingGuide: a.readingGuide === "off" ? "regua" : "off" }));
    else return;
    evento.preventDefault();
  };
  if (recursos.atalhos) {
    window.addEventListener("keydown", aoTeclar);
    limpezas.push(() => window.removeEventListener("keydown", aoTeclar));
  }

  // ── montar ──
  const colocar = () => { document.body.append(escopo); montarTudo(); aplicarEfeitos(); };
  if (document.body) colocar(); else document.addEventListener("DOMContentLoaded", colocar, { once: true });

  const api = {
    abrirPainel,
    fecharPainel: () => definirAberto(false),
    alternarPainel,
    abrirPrancha,
    get alertasVisuais() { return config.visualAlerts; },
    get config() { return { ...config }; },
    atualizar,
    restaurar: () => atualizar({ ...padrao }, t.painel.statusRestaurado),
    avisar,
    piscarTela,
    falar: (texto) => falar(texto, voz()),
    /** Troca o idioma do menu e da prancha ao vivo (ex.: pelo seletor de idioma do site). */
    definirIdioma(codigo) {
      idiomaPedido = codigo || "pt-BR";
      calcularTextos();
      prancha.janela?.fechar();
      janelaAberta?.fechar();
      montarTudo();
    },
    destruir() {
      definirAberto(false, { semFoco: true });
      prancha.janela?.fechar();
      janelaAberta?.fechar();
      guia?.destruir();
      Object.values(efeitos).forEach((f) => f());
      limpezas.forEach((f) => f());
      desativarVLibras();
      clearTimeout(tempoStatus);
      escopo.remove();
      escopoBotao.remove();
      limpar();
    },
  };
  return { api, destruir: api.destruir };
}

export { piscarTela, falar, pararFala };
