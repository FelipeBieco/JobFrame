import { defineConfig, devices } from "@playwright/test";
import { fileURLToPath } from "node:url";
// Testes do JobFrame. O servidor local (ferramentas/servir.mjs, porta 8766) sobe sozinho; se já estiver aberto, é reaproveitado.
// Para usar um Chrome já instalado: CHROME_PATH=/caminho/do/chrome npm test
const chrome = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {};
const comum = { timezoneId: "America/Sao_Paulo", locale: "pt-BR", acceptDownloads: true };
export default defineConfig({
  testDir: ".",
  testMatch: "**/*.spec.js",
  fullyParallel: true,
  reporter: "list",
  timeout: 45000,
  use: { baseURL: process.env.BASE_URL || "http://localhost:8766/" },
  ...(process.env.BASE_URL ? {} : {
    webServer: { command: "node ferramentas/servir.mjs", cwd: fileURLToPath(new URL("..", import.meta.url)), url: "http://localhost:8766/", reuseExistingServer: true, timeout: 30000 },
  }),
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, ...comum, ...chrome } },
    { name: "celular", use: { ...devices["Pixel 7"], ...comum, ...chrome } },
  ],
});
