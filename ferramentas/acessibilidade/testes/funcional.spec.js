import { expect, test } from "@playwright/test";
import { abrirLimpo, html, opcao, painel } from "./ajuda";

test.beforeEach(async ({ page }) => abrirLimpo(page));

const focoDentro = (page, seletor) => page.evaluate((s) => Boolean(document.activeElement?.closest(s)), seletor);

test.describe("teclado e foco", () => {
  test("abrir o painel leva o foco para dentro e Tab não escapa", async ({ page }) => {
    await page.locator(".a11y-gatilho").click();
    await expect(painel(page)).toHaveClass(/a11y-painel--aberto/);
    expect(await focoDentro(page, ".a11y-painel")).toBe(true);
    for (let i = 0; i < 80; i += 1) await page.keyboard.press("Tab");
    expect(await focoDentro(page, ".a11y-painel")).toBe(true);
    for (let i = 0; i < 10; i += 1) await page.keyboard.press("Shift+Tab");
    expect(await focoDentro(page, ".a11y-painel")).toBe(true);
  });

  test("Esc fecha uma camada por vez e devolve o foco", async ({ page }) => {
    await page.locator(".a11y-gatilho").click();
    await opcao(page, "Guia de Comandos").click();
    await expect(page.locator(".a11y-janela")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".a11y-janela")).toHaveCount(0);
    await expect(painel(page)).toHaveClass(/a11y-painel--aberto/);
    await expect(opcao(page, "Guia de Comandos")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(painel(page)).not.toHaveClass(/a11y-painel--aberto/);
    await expect(page.locator(".a11y-gatilho")).toBeFocused();
  });

  test("painel fechado não recebe foco", async ({ page }) => {
    for (let i = 0; i < 15; i += 1) await page.keyboard.press("Tab");
    expect(await focoDentro(page, ".a11y-painel")).toBe(false);
  });

  test("atalhos Alt + tecla", async ({ page }) => {
    await page.keyboard.press("Alt+KeyA");
    await expect(painel(page)).toHaveClass(/a11y-painel--aberto/);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Alt+KeyC");
    await expect(html(page)).toHaveAttribute("data-a11y-contraste", "");
    await page.keyboard.press("Alt+KeyC");
    await expect(html(page)).not.toHaveAttribute("data-a11y-contraste");
    await page.keyboard.press("Alt+Equal");
    expect(await page.evaluate(() => document.documentElement.style.fontSize)).toBe("18px");
    await page.keyboard.press("Alt+Minus");
    expect(await page.evaluate(() => document.documentElement.style.fontSize)).toBe("");
  });

  test("AltGr (Ctrl+Alt) não dispara atalhos", async ({ page }) => {
    await page.keyboard.press("Control+Alt+KeyC");
    await expect(html(page)).not.toHaveAttribute("data-a11y-contraste");
  });
});

test.describe("lado do painel", () => {
  test("pelo botão entra da direita, encosta na borda e não tem linha ao redor", async ({ page }) => {
    const caixa = () => painel(page).evaluate((el) => el.getBoundingClientRect().toJSON());
    const tela = await page.evaluate(() => document.documentElement.clientWidth);
    expect((await caixa()).left).toBeGreaterThanOrEqual(tela);
    await page.locator(".a11y-gatilho").click();
    await expect.poll(async () => (await caixa()).right).toBe(tela);
    const bordas = await painel(page).evaluate((el) => {
      const c = getComputedStyle(el);
      return [c.borderLeftWidth, c.borderRightWidth];
    });
    expect(bordas).toEqual(["0px", "0px"]);
    const topo = await page.locator(".a11y-painel__topo").evaluate((el) => el.getBoundingClientRect().toJSON());
    const c = await caixa();
    expect([topo.left, topo.right]).toEqual([c.left, c.right]);
  });

  test("no celular ocupa 90% da largura, e tocar na faixa que sobra fecha", async ({ page }) => {
    for (const largura of [320, 390, 480]) {
      await page.setViewportSize({ width: largura, height: 800 });
      await page.locator(".a11y-gatilho").click();
      await expect.poll(() => painel(page).evaluate((el) => Math.round(el.getBoundingClientRect().left))).toBe(Math.round(largura * 0.1));
      await page.mouse.click(8, 400);
      await expect(painel(page)).not.toHaveClass(/a11y-painel--aberto/);
    }
  });

  test("o botão flutuante fica à direita, com 44 px ou mais, e para de pulsar", async ({ page }) => {
    const b = await page.locator(".a11y-gatilho").evaluate((el) => {
      const r = el.getBoundingClientRect();
      const c = getComputedStyle(el);
      return { largura: r.width, centro: r.left + r.width / 2, tela: innerWidth, vezes: c.animationIterationCount };
    });
    expect(b.largura).toBeGreaterThanOrEqual(44);
    expect(b.centro).toBeGreaterThan(b.tela / 2);
    expect(b.vezes).toBe("2");
  });
});

test.describe("efeitos na página", () => {
  test("cada opção liga e desliga o atributo no <html>", async ({ page }) => {
    await page.locator(".a11y-gatilho").click();
    const casos = [
      ["Destacar Links", "data-a11y-links"],
      ["Foco Aumentado", "data-a11y-foco"],
      ["Reduzir Animações", "data-a11y-sem-animacao"],
      ["Alertas visuais", "data-a11y-alertas"],
    ];
    for (const [rotulo, atributo] of casos) {
      await opcao(page, rotulo).click();
      await expect(opcao(page, rotulo)).toHaveAttribute("aria-pressed", "true");
      await expect(html(page)).toHaveAttribute(atributo, "");
      await opcao(page, rotulo).click();
      await expect(html(page)).not.toHaveAttribute(atributo);
    }
  });

  test("modo de visão aplica o filtro e Restaurar limpa tudo", async ({ page }) => {
    await page.locator(".a11y-gatilho").click();
    await opcao(page, "Acromatopsia").click();
    await expect(html(page)).toHaveAttribute("data-a11y-visao", "achromatopsia");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).filter)).toContain("url");
    await opcao(page, "Restaurar Padrões").click();
    await expect(html(page)).not.toHaveAttribute("data-a11y-visao");
  });

  test("configurações continuam depois de recarregar", async ({ page }) => {
    await page.keyboard.press("Alt+KeyC");
    await page.reload();
    await expect(html(page)).toHaveAttribute("data-a11y-contraste", "");
  });

  test("alerta visual pisca quando aparece um aviso", async ({ page }) => {
    await page.locator(".a11y-gatilho").click();
    await opcao(page, "Alertas visuais").click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Testar aviso" }).click();
    await expect(html(page)).toHaveClass(/a11y-alerta/);
  });
});

test.describe("prancha de comunicação", () => {
  test("monta a frase e escreve no campo que estava em uso (estado React)", async ({ page }) => {
    await page.locator("#msg").click();
    await page.keyboard.press("Alt+KeyP");
    const prancha = page.getByRole("dialog", { name: "Prancha de comunicação" });
    await prancha.locator(".a11y-prancha__cartao", { hasText: "Sim" }).first().click();
    await prancha.locator(".a11y-prancha__cartao", { hasText: "Obrigado" }).click();
    await prancha.getByRole("button", { name: "Usar na mensagem" }).click();
    await expect(page.getByTestId("eco")).toHaveText("Digitado: Sim Obrigado");
    await expect(page.locator(".a11y-aviso")).toBeVisible();
  });

  test("salva frases próprias", async ({ page }) => {
    await page.keyboard.press("Alt+KeyP");
    await page.getByRole("tab", { name: "Minhas frases" }).click();
    await page.getByLabel("Nova frase").fill("Posso sair mais cedo?");
    await page.getByRole("button", { name: "Salvar frase" }).click();
    await expect(page.locator(".a11y-prancha__cartao", { hasText: "Posso sair mais cedo?" })).toBeVisible();
  });
});
