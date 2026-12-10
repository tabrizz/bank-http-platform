import { defineConfig } from 'tsdown';

// Mismo formato de publicación que el núcleo: ESM y CJS, con publint y attw
// validando la resolución en cada build. React y el núcleo son peer
// dependencies, así que tsdown los deja fuera del bundle; el consumidor
// aporta su propia copia y se evita tener dos `HttpError` distintos.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  exports: true,
  publint: true,
  attw: { profile: 'node16', level: 'error' },
});
