import { useEffect, useState } from 'react';
import { createLatestExecutorStore } from './latest-executor-store';
import type { MutationResult } from './types';
import { useRequestStore } from './use-request-store';

/**
 * Prepara una escritura (POST, PUT o DELETE) que se ejecuta solo al llamar
 * a `mutate`, normalmente desde un evento de la UI.
 *
 * Igual que `useQuery`, delega todo el ciclo de vida en un `RequestStore`
 * del núcleo. `mutate` nunca rechaza: devuelve el estado final, de modo que
 * el componente decide qué hacer con `data` o `error` sin try/catch.
 *
 * @param mutator Función que hace la petición. Recibe la señal de
 * cancelación y las variables pasadas a `mutate`.
 */
export function useMutation<TData, TVariables>(
  mutator: (signal: AbortSignal, variables: TVariables) => Promise<TData>,
): MutationResult<TData, TVariables> {
  // El store se crea una vez; en cada render solo se le pasa el mutator más
  // reciente, que puede ser un closure nuevo.
  const [{ store, setExecutor }] = useState(() =>
    createLatestExecutorStore<TData, [TVariables]>(mutator),
  );
  useEffect(() => {
    setExecutor(mutator);
  });

  // Si el componente se desmonta con una escritura en curso, se cancela para
  // no actualizar el estado de algo que ya no está en pantalla.
  useEffect(() => () => store.abort(), [store]);

  const state = useRequestStore(store);

  return {
    ...state,
    mutate: (variables) => store.execute(variables),
    reset: store.reset,
    abort: store.abort,
  };
}
