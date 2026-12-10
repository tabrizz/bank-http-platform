import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // browser.ts solo corre dentro de un Service Worker real.
      exclude: ['src/browser.ts'],
      reporter: ['text', 'lcov'],
    },
  },
});
