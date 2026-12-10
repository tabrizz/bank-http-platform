import {
  createRequestStore,
  type RequestExecutor,
  type RequestStore,
  type RequestStoreOptions,
} from '@fe-platform/http-client';

/** Store del núcleo más una forma de cambiarle la función que ejecuta. */
export interface LatestExecutorStore<TData, TArgs extends unknown[]> {
  store: RequestStore<TData, TArgs>;
  setExecutor: (executor: RequestExecutor<TData, TArgs>) => void;
}

/**
 * Crea un `RequestStore` cuyo executor se puede reemplazar sin recrearlo.
 *
 * Los componentes suelen pasar un closure nuevo en cada render. Si el store
 * se recreara con cada uno, perdería su estado y su petición en curso. Acá
 * el store se crea una vez y siempre llama al último executor registrado.
 * Se usa una variable de closure en lugar de un `ref` para que la regla
 * `react-hooks/refs` no lo marque como una lectura durante el render.
 */
export function createLatestExecutorStore<TData, TArgs extends unknown[]>(
  executor: RequestExecutor<TData, TArgs>,
  options?: RequestStoreOptions<TData>,
): LatestExecutorStore<TData, TArgs> {
  let current = executor;
  return {
    store: createRequestStore<TData, TArgs>((signal, ...args) => current(signal, ...args), options),
    setExecutor(next) {
      current = next;
    },
  };
}
