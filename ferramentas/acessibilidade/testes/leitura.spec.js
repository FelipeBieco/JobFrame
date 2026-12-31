import { expect, test } from "@playwright/test";
import { abrirLimpo, html, opcao, semViolacoes } from "./ajuda";

// Etapa 2: recursos para dislexia, TDAH e baixa visão.

test.beforeEach(async ({ page }) => {
  await abrirLimpo(page);
  await page.locator(".a11y-gatilho").click();
});

const fonteDe = (page, seletor) => page.locator(seletor).first().evaluate((el) => getComputedStyle(el).fontFamily);

test("fonte para dislexia é aplicada e carregada, sem mexer em código", async ({ page }) => {
  await opcao(page, "Fonte para dislexia").click();
  await expect(html(page)).toHaveAttribute("data-a11y-fonte", "dislexia");
  expect(await fonteDe(page, "h1")).toContain("A11y OpenDyslexic");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('16px "A11y OpenDyslexic"'))).toBe(true);
  await opcao(page, "Fonte do site").click();
  await expect(html(page)).not.toHaveAttribute("data-a11y-fonte");
  expect(await fonteDe(page, "h1")).not.toContain("OpenDyslexic");
});

test("fonte legível", async ({ page }) => {
  await opcao(page, "Fonte legível").click();
  expect(await fonteDe(page, "p")).toContain("Atkinson");
});

test("espaçamento amplo atende aos valores da WCAG 1.4.12", async ({ page }) => {
  await opcao(page, "Amplo").click();
  const medidas = await page.locator("main p").first().evaluate((el) => {
    const css = getComputedStyle(el);
    const px = parseFloat(css.fontSize);
    return {
      linha: parseFloat(css.lineHeight) / px,
      letra: parseFloat(css.letterSpacing) / px,
      palavra: parseFloat(css.wordSpacing) / px,
      paragrafo: parseFloat(css.marginBottom) / px,
    };
  });
  expect(medidas.linha).toBeGreaterThanOrEqual(1.5);
  expect(medidas.letra).toBeGreaterThanOrEqual(0.119);
  expect(medidas.palavra).toBeGreaterThanOrEqual(0.159);
  expect(medidas.paragrafo).toBeGreaterThanOrEqual(2);
});

test("régua de leitura acompanha o mouse e não bloqueia cliques", async ({ page, isMobile }) => {
  test.skip(isMobile, "no celular a régua segue o toque; o mouse não existe");
  await opcao(page, "Régua").click();
  await page.keyboard.press("Escape");
  const guia = page.getByTestId("a11y-guia");
  await expect(guia).toHaveClass(/a11y-guia--regua/);
  await page.mouse.move(300, 420);
  await expect.poll(() => guia.evaluate((el) => el.style.getPropertyValue("--a11y-guia-y"))).toBe("420px");
  await page.locator("#msg").click();
  await expect(page.locator("#msg")).toBeFocused();
});

test("máscara de leitura e atalho Alt+R", async ({ page }) => {
  await opcao(page, "Máscara").click();
  await expect(page.getByTestId("a11y-guia")).toHaveClass(/a11y-guia--mascara/);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+KeyR");
  await expect(page.getByTestId("a11y-guia")).toHaveCount(0);
  await page.keyboard.press("Alt+KeyR");
  await expect(page.getByTestId("a11y-guia")).toHaveClass(/a11y-guia--regua/);
});

test("régua segue o foco do teclado", async ({ page }) => {
  await opcao(page, "Régua").click();
  await page.keyboard.press("Escape");
  await page.locator("#msg").focus();
  const centro = await page.locator("#msg").evaluate((el) => { const r = el.getBoundingClientRect(); return Math.round(r.top + r.height / 2); });
  await expect.poll(async () => Math.round(parseFloat(await page.getByTestId("a11y-guia").evaluate((el) => el.style.getPropertyValue("--a11y-guia-y"))))).toBe(centro);
});

test("cursor grande", async ({ page }) => {
  await opcao(page, "Cursor grande").click();
  expect(await page.locator("body").evaluate((el) => getComputedStyle(el).cursor)).toContain("data:image/svg+xml");
});

test("painel com os novos recursos ligados continua sem violações", async ({ page }) => {
  await opcao(page, "Fonte para dislexia").click();
  await opcao(page, "Amplo").click();
  await opcao(page, "Máscara").click();
  await semViolacoes(page);
});
