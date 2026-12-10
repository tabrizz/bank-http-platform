import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: { port: 5174 },
  test: {
    // jsdom porque las pruebas montan la app completa, con diálogos y formularios reales.
    environment: 'jsdom',
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,vue}'],
      // main.ts solo arranca el Service Worker y monta la app; se valida con el build.
      exclude: ['src/main.ts'],
      // lcov es el formato estándar que leen las herramientas de cobertura (y el
      // artefacto `coverage` del CI); text es para leerlo en la terminal.
      reporter: ['text', 'lcov'],
    },
  },
});
