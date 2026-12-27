import { defineConfig } from "@playwright/test";

/** Usa o Chrome instalado e a versão de produção (rode `npm run build` antes). */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  use: { baseURL: "http://localhost:3123", channel: "chrome", viewport: { width: 1366, height: 768 } },
  // sem a chave de e-mail: nenhum teste consegue enviar mensagem de verdade
  webServer: { command: "npx next start -p 3123", url: "http://localhost:3123", reuseExistingServer: false, env: { RESEND_API_KEY: "" } },
});
