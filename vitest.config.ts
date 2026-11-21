import { defineConfig } from 'vitest/config';

// npm test kör enhetstester och integrationstester.
// E2e-testerna körs med Playwright (npm run test:e2e).
// Testerna i tests/instabila har en egen konfiguration (npm run test:instabila).
export default defineConfig({
  test: {
    include: ['tests/enhet/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/server.ts'],
      reporter: ['text'],
    },
  },
});
