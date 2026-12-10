import { createRequestStore, type RequestState } from '@fe-platform/http-client';
import { useRequestStore, type RequestStateRefs } from './use-request-store';

/** Resultado de `useMutation`. */
export interface MutationResult<TData, TVariables> extends RequestStateRefs<TData> {
  /** Ejecuta la operación. Nunca rechaza: el resultado queda en el estado devuelto. */
  mutate: (variables: TVariables) => Promise<RequestState<TData>>;
  /** Cancela lo que esté en curso y vuelve a `idle`. */
  reset: () => void;
  /** Cancela la operación en curso. */
  abort: () => void;
}

/**
 * Operación de escritura (POST, PUT, DELETE) que se dispara a mano.
 *
 * A diferencia de `useQuery`, nunca se ejecuta sola: crear un movimiento
 * solo debe pasar cuando el usuario lo pide.
 *
 * @example
 * const { mutate, isLoading } = useMutation((signal, body: NewMovement) =>
 *   client.post<Movement>('/movements', body, { signal }).then((r) => r.data),
 * );
 */
export function useMutation<TData, TVariables>(
  mutator: (signal: AbortSignal, variables: TVariables) => Promise<TData>,
): MutationResult<TData, TVariables> {
  const store = createRequestStore<TData, [TVariables]>(mutator);

  return {
    ...useRequestStore(store),
    mutate: (variables) => store.execute(variables),
    reset: () => {
      store.reset();
    },
    abort: () => {
      store.abort();
    },
  };
}
