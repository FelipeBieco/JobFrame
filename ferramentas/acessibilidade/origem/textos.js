import * as ptBR from "./idiomas/pt-BR.js";
import * as en from "./idiomas/en.js";
import * as es from "./idiomas/es.js";

/**
 * Idiomas que já vêm prontos. Cada um tem `textos` (todo o menu) e `prancha` (conjuntos de cartões).
 * Para outro idioma: passe `textos` e `categoriasPrancha` completos no provedor
 * (o que faltar aparece em português).
 */
export const IDIOMAS = { "pt-BR": ptBR, en, es };

export const IDIOMA_PADRAO = "pt-BR";

/** Conjuntos de cartões disponíveis na prancha. */
export const CONJUNTOS_PRANCHA = ["basico", "escola", "saude", "trabalho"];

/** "pt", "pt-PT", "pt-BR" → "pt-BR"; "en-US" → "en"; "es-AR" → "es"; outros → português. */
export function resolverIdioma(codigo) {
  const base = String(codigo ?? "").toLowerCase().split(/[-_]/)[0];
  if (base === "pt") return "pt-BR";
  return IDIOMAS[base] ? base : IDIOMA_PADRAO;
}

/** Cartões da prancha no idioma pedido, juntando os conjuntos na ordem dada. */
export function categoriasDaPrancha(idioma, conjuntos = ["basico"]) {
  const { prancha } = IDIOMAS[resolverIdioma(idioma)];
  return conjuntos.flatMap((nome) => prancha[nome] ?? []);
}

/** Compatibilidade com a v1. */
export const TEXTOS_PT_BR = ptBR.textos;

const ehObjeto = (v) => v && typeof v === "object" && !Array.isArray(v);

/** Junta os textos do projeto com os padrões (só sobrescreve o que foi passado). */
export function juntarTextos(base, extra) {
  if (!ehObjeto(extra)) return base;
  const saida = { ...base };
  for (const [chave, valor] of Object.entries(extra)) {
    saida[chave] = ehObjeto(valor) && ehObjeto(base[chave]) ? juntarTextos(base[chave], valor) : valor;
  }
  return saida;
}
