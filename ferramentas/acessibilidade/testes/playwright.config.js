import { defineConfig, devices } from "@playwright/test";
import { fileURLToPath } from "node:url";
// Testes do pacote React original, sem mudanças além do endereço, rodando contra a versão em JS puro.
const chrome = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {};
export default defineConfig({
  testDir: ".",
  testMatch: "**/*.spec.js",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://localhost:8766/ferramentas/acessibilidade/exemplo/" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], ...chrome } },
    { name: "celular", use: { ...devices["Pixel 7"], ...chrome } },
  ],
  // O servidor local da raiz do projeto sobe sozinho; se já estiver aberto, é reaproveitado.
  webServer: { command: "node ferramentas/servir.mjs", cwd: fileURLToPath(new URL("../../../", import.meta.url)), url: "http://localhost:8766/", reuseExistingServer: true, timeout: 30000 },
});
