import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  test: {
    // Los componentes se montan en un DOM simulado; MSW intercepta `fetch` en Node.
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    // Sin `globals`, Testing Library no desmonta solo entre tests; lo hace este setup.
    setupFiles: ['test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // `main.tsx` solo arranca el Service Worker y monta la app en el navegador.
      exclude: ['src/main.tsx'],
      // lcov es el formato estándar que leen las herramientas de cobertura (y el
      // artefacto `coverage` del CI); text es para leerlo en la terminal.
      reporter: ['text', 'lcov'],
    },
  },
});
