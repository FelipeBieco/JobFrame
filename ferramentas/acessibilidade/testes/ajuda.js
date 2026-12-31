import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

// Regras WCAG 2.0, 2.1 e 2.2 nos níveis A e AA, mais as boas práticas do axe.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

/** Roda o axe só no menu (o resto da página é do projeto, não do pacote) e falha com a lista legível. */
export async function semViolacoes(page, seletor = ".a11y-escopo") {
  // No meio de uma transição ou da animação de entrada de uma janela, o contraste medido não é o final.
  // (Adaptado para o JobFrame: o pacote espera só as transições; com o computador ocupado, a entrada da janela também pegava.)
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity));
  const { violations } = await new AxeBuilder({ page }).include(seletor).withTags(TAGS).analyze();
  const resumo = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n   ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join("\n   ")}`);
  expect(resumo, resumo.join("\n")).toEqual([]);
}

/** Começa cada teste com o navegador limpo (sem configurações salvas). */
export async function abrirLimpo(page) {
  await page.goto("./");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

export const painel = (page) => page.locator(".a11y-painel");
export const opcao = (page, texto) => page.locator(".a11y-opcao", { hasText: texto });
export const html = (page) => page.locator("html");
