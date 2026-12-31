import { expect, test } from "@playwright/test";
import { abrirLimpo, opcao, painel, semViolacoes } from "./ajuda";

// Toques de verdade do Chrome (CDP), e não eventos criados por JavaScript.
async function arrastar(page, de, ate, { soltar = true, passos = 12, pausa = 16 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await toque("touchStart", ...de);
  for (let i = 1; i <= passos; i += 1) {
    await toque("touchMove", de[0] + ((ate[0] - de[0]) * i) / passos, de[1] + ((ate[1] - de[1]) * i) / passos);
    await page.waitForTimeout(pausa);
  }
  if (soltar) await toque("touchEnd");
}
const caixa = (page) => painel(page).evaluate((el) => el.getBoundingClientRect().toJSON());

test.beforeEach(async ({ page }) => abrirLimpo(page));

test.describe("arraste no celular", () => {
  test.skip(({ isMobile }) => !isMobile, "o gesto só existe em tela de toque");

  test("da esquerda para a direita abre pela esquerda, acompanha o dedo e fecha de volta", async ({ page }) => {
    await arrastar(page, [40, 300], [240, 305], { soltar: false });
    const meio = await caixa(page);
    expect(meio.left).toBeLessThan(0);
    expect(meio.right).toBeGreaterThan(150);
    await arrastar(page, [40, 300], [300, 305]);
    await expect(painel(page)).toHaveClass(/a11y-painel--aberto/);
    await expect.poll(async () => (await caixa(page)).left).toBe(0);
    await semViolacoes(page);
    await arrastar(page, [300, 400], [40, 405]);
    await expect(painel(page)).not.toHaveClass(/a11y-painel--aberto/);
    await expect(painel(page)).toBeHidden();
  });

  test("depois do arraste, o botão continua abrindo pela direita", async ({ page }) => {
    await arrastar(page, [40, 300], [300, 305]);
    await page.keyboard.press("Escape");
    await expect(painel(page)).toBeHidden();
    await page.locator(".a11y-gatilho").click();
    await expect(painel(page)).not.toHaveClass(/a11y-painel--esquerda/);
    const tela = await page.evaluate(() => document.documentElement.clientWidth);
    await expect.poll(async () => (await caixa(page)).right).toBe(tela);
    await arrastar(page, [60, 400], [340, 405]);
    await expect(painel(page)).toBeHidden();
  });

  test("não abre ao rolar a página, arrastar pouco, vir da direita ou mexer numa fileira que rola", async ({ page }) => {
    // O próprio Chrome volta de página ao puxar para o lado; aqui só interessa o painel.
    await page.addStyleTag({ content: "html, body { overscroll-behavior-x: none }" });
    await arrastar(page, [40, 200], [70, 500]);
    await arrastar(page, [40, 200], [90, 202], { pausa: 60 });
    await arrastar(page, [300, 200], [60, 202]);
    await arrastar(page, [250, 200], [390, 202]);
    const y = await page.getByTestId("fileira").evaluate((el) => { el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    await arrastar(page, [40, y], [300, y]);
    await expect(painel(page)).not.toHaveClass(/a11y-painel--aberto|--arrastando/);
    await expect(painel(page)).toBeHidden();
  });
});

test("no computador, arrastar não abre o painel", async ({ page, isMobile }) => {
  test.skip(isMobile, "coberto acima");
  await page.mouse.move(40, 300);
  await page.mouse.down();
  await page.mouse.move(500, 300, { steps: 10 });
  await page.mouse.up();
  await expect(painel(page)).toBeHidden();
});

test("o Guia de Comandos explica o arraste", async ({ page }) => {
  await page.locator(".a11y-gatilho").click();
  await opcao(page, "Guia de Comandos").click();
  const guia = page.getByRole("dialog", { name: "Guia de Comandos" });
  await expect(guia.getByText("Arraste da esquerda para a direita")).toBeVisible();
  await expect(guia.getByRole("heading", { level: 3 })).toHaveCount(2);
});

test("o botão flutuante vem logo depois do link de pular", async ({ page }) => {
  await page.keyboard.press("Tab");
  await expect(page.locator(".pular")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".a11y-gatilho")).toBeFocused();
  await expect(page.locator(".a11y-gatilho")).toHaveCount(1);
  await page.goto("./?botao-padrao");
  await page.keyboard.press("Tab");
  await expect(page.locator(".a11y-gatilho")).toBeFocused();
});

test("destacar links usa contorno, sem sublinhado", async ({ page }) => {
  await page.addStyleTag({ content: "a { text-decoration: none }" });
  await page.locator(".a11y-gatilho").click();
  await opcao(page, "Destacar Links").click();
  const estilo = await page.locator("main a").first().evaluate((el) => { const c = getComputedStyle(el); return [c.outlineStyle, c.outlineWidth, c.textDecorationLine]; });
  expect(estilo).toEqual(["solid", "2px", "none"]);
});

test("todos os botões do menu têm 44 px ou mais", async ({ page }) => {
  const pequenos = (seletor) => page.locator(`${seletor} button:visible`).evaluateAll((els) => els
    .map((el) => [el.textContent || el.getAttribute("aria-label"), el.offsetWidth, el.offsetHeight]).filter(([, l, a]) => l < 44 || a < 44));
  await page.locator(".a11y-gatilho").click();
  expect(await pequenos(".a11y-painel")).toEqual([]);
  await opcao(page, "Guia de Comandos").click();
  expect(await pequenos(".a11y-janela")).toEqual([]);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+KeyP");
  await page.locator(".a11y-prancha__cartao").first().click();
  expect(await pequenos(".a11y-janela")).toEqual([]);
});

test("sem tema, o menu segue a cor do site e escurece só o necessário para o texto branco", async ({ page }) => {
  await page.goto("./?cor-do-site");
  const cor = () => page.locator(".a11y-painel__topo").evaluate((el) => {
    const x = document.createElement("canvas").getContext("2d");
    x.fillStyle = getComputedStyle(el).backgroundColor;
    x.fillRect(0, 0, 1, 1);
    return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3);
  });
  const [r, g, b] = await cor();
  expect(r).toBeGreaterThan(g);
  expect(g).toBeGreaterThan(b);
  await page.locator(".a11y-gatilho").click();
  await semViolacoes(page);
  await page.addStyleTag({ content: ":root[data-theme='dark'] { --cor-principal: #10316b }" });
  await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  await expect.poll(cor).toEqual([16, 49, 107]);
});
