import { defineConfig } from 'tsdown';

// Mismo formato de publicación que el core: ESM y CJS, con tipos.
// `vue` y `@fe-platform/http-client` son peerDependencies, así que tsdown
// los deja fuera del bundle. Eso garantiza una sola copia de Vue y del core
// en la app; si se empaquetaran, `HttpError` y la reactividad se duplicarían.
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
