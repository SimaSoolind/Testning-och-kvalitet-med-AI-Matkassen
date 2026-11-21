import { defineConfig } from 'vitest/config';

// Testerna i tests/instabila togs ur npm test eftersom de "ibland blir röda".
// Ingen har tagit reda på varför.
export default defineConfig({
  test: {
    include: ['tests/instabila/**/*.test.ts'],
  },
});
