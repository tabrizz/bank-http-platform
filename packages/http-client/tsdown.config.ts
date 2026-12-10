import { defineConfig } from 'tsdown';

// Se publica en ESM y CJS para que lo adopten tanto proyectos modernos
// como equipos con tooling más antiguo (Jest en CJS, por ejemplo).
// publint y attw validan en cada build que el paquete se resuelva bien.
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
