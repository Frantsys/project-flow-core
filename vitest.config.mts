import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    // "server-only" lança erro fora do servidor do Next; nos testes ele não tem papel
    alias: { "server-only": fileURLToPath(new URL("./test/stubs/empty.ts", import.meta.url)) },
  },
  test: {
    environment: "node",
    // e2e/ roda no Playwright, não no Vitest
    exclude: [...configDefaults.exclude, "e2e/**"],
    globalSetup: ["./test/global-setup.ts"],
    setupFiles: ["./test/setup.ts"],
    // um só MongoDB em memória para todos os arquivos: rodar em sequência evita um teste apagar dados de outro
    fileParallelism: false,
    // `npm run test:coverage`: o CI falha se a cobertura do servidor e de lib/ cair abaixo do piso
    coverage: {
      provider: "v8",
      include: ["server/**", "lib/**"],
      exclude: ["**/__tests__/**"],
      reporter: ["text-summary", "json-summary"],
      thresholds: { statements: 80, branches: 65, functions: 80, lines: 84 },
    },
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
