import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // jsdom porque los composables se prueban montados en un componente real.
    environment: 'jsdom',
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // lcov es el formato estándar que leen las herramientas de cobertura (y el
      // artefacto `coverage` del CI); text es para leerlo en la terminal.
      reporter: ['text', 'lcov'],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
