import { defineConfig } from 'vitest/config';

// Mutationstestet kör om testerna en gång per mutant.
// Därför används bara enhetstesterna, som går på millisekunder.
export default defineConfig({
  test: {
    include: ['tests/enhet/**/*.test.ts'],
  },
});
