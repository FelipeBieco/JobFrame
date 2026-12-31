import { expect, test } from "@playwright/test";
import { abrirLimpo, painel, semViolacoes } from "./ajuda";

// Varredura automática de acessibilidade (axe-core) em cada estado do menu.
// Isso pega erros de estrutura (rótulos, contraste de cor, ARIA, nomes de botão),
// mas não substitui teste com leitor de tela e com pessoas com deficiência.

test.beforeEach(async ({ page }) => abrirLimpo(page));

test("botão flutuante fechado", async ({ page }) => {
  await expect(page.locator(".a11y-gatilho")).toBeVisible();
  await semViolacoes(page);
});

test("painel aberto", async ({ page }) => {
  await page.locator(".a11y-gatilho").click();
  await expect(painel(page)).toHaveClass(/a11y-painel--aberto/);
  // O nome falado inclui o texto visível (quem usa comando de voz diz "clicar A-").
  await expect(page.getByRole("button", { name: "A- Diminuir fonte", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "A+ Aumentar fonte", exact: true })).toBeVisible();
  await semViolacoes(page);
});

test("painel em alto contraste", async ({ page }) => {
  await page.locator(".a11y-gatilho").click();
  await page.locator(".a11y-opcao", { hasText: "Alto Contraste" }).click();
  await semViolacoes(page);
});

test("janela de atalhos", async ({ page }) => {
  await page.locator(".a11y-gatilho").click();
  await page.locator(".a11y-opcao", { hasText: "Guia de Comandos" }).click();
  await expect(page.getByRole("dialog", { name: "Guia de Comandos" })).toBeVisible();
  await semViolacoes(page, ".a11y-janela");
});

test("janela de ajuda", async ({ page }) => {
  await page.locator(".a11y-gatilho").click();
  await page.locator(".a11y-opcao", { hasText: /^\s*Ajuda$/ }).click();
  await expect(page.getByRole("dialog", { name: "Ajuda de Acessibilidade" })).toBeVisible();
  await semViolacoes(page, ".a11y-janela");
});

test("prancha de comunicação", async ({ page }) => {
  await page.keyboard.press("Alt+KeyP");
  await expect(page.getByRole("dialog", { name: "Prancha de comunicação" })).toBeVisible();
  await page.locator(".a11y-prancha__cartao").first().click();
  await semViolacoes(page, ".a11y-janela");
  await page.getByRole("tab", { name: "Minhas frases" }).click();
  await semViolacoes(page, ".a11y-janela");
});

test("aviso interno", async ({ page }) => {
  await page.getByRole("button", { name: "Testar aviso" }).click();
  await expect(page.locator(".a11y-aviso")).toBeVisible();
  await semViolacoes(page);
});
