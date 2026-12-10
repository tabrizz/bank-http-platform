import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Los hooks necesitan un DOM para montar componentes.
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    // Sin `globals`, Testing Library no desmonta solo entre tests; lo hace este setup.
    setupFiles: ['test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // lcov es el formato estándar que leen las herramientas de cobertura (y el
      // artefacto `coverage` del CI); text es para leerlo en la terminal.
      reporter: ['text', 'lcov'],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
