import { expect, test } from "@playwright/test";
import { opcao, semViolacoes } from "./ajuda";

// Etapa 3: menu e prancha em vários idiomas, prancha em conjuntos.

test("inglês pela prop idioma: painel, janelas e prancha", async ({ page }) => {
  await page.goto("./?lang=en");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: "Open accessibility settings panel" }).click();
  await expect(page.getByRole("dialog", { name: "Accessibility Settings" })).toBeVisible();
  await expect(opcao(page, "Dyslexia font")).toBeVisible();
  await semViolacoes(page);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+KeyP");
  const prancha = page.getByRole("dialog", { name: "Communication board" });
  await expect(prancha.getByRole("tab", { name: "Quick answers" })).toBeVisible();
  await expect(prancha.getByRole("tab", { name: "Health and body" })).toBeVisible();
  await expect(prancha.getByRole("tab", { name: "Work and service" })).toBeVisible();
});

test("espanhol e troca de idioma ao vivo pelo seletor do projeto", async ({ page }) => {
  await page.goto("./");
  await page.locator(".a11y-gatilho").click();
  await expect(page.getByRole("dialog", { name: "Configurações de Acessibilidade" })).toBeVisible();
  await page.getByLabel("Idioma / Language").selectOption("es");
  await expect(page.getByRole("dialog", { name: "Configuración de Accesibilidad" })).toBeVisible();
  await expect(opcao(page, "Fuente para dislexia")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+KeyP");
  await expect(page.getByRole("dialog", { name: "Tablero de comunicación" }).getByRole("tab", { name: "Escuela y actividades" })).toBeVisible();
});

test("idioma sem tradução cai para português", async ({ page }) => {
  await page.goto("./?lang=fr");
  await page.locator(".a11y-gatilho").click();
  await expect(page.getByRole("dialog", { name: "Configurações de Acessibilidade" })).toBeVisible();
});
